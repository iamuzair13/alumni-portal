import { NextResponse } from "next/server";
import { sql } from "@/lib/dbconnect";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import { join } from "path";
import { sendAlumniCardApplicationReceivedEmail } from "@/lib/email";
import { auth } from "@/lib/auth";
import { canModify } from "@/lib/alumniProfile";
import { isCardPictureUpdateAllowed } from "@/lib/alumniCardImage";
import { ALUMNI_CARD_VALIDITY_ISO } from "@/lib/cardValidity";
import { logAdminAction } from "@/lib/adminActivityLog";
import { diffCardFields, transitionOnHoldToUnderReview, sessionUserId, notifyAdminsOfResubmission } from "@/lib/cardResubmission";

const CARD_UPLOAD_DIR = join(process.cwd(), "public", "images");
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

function sanitizeSapId(input: string | null | undefined): string {
  if (!input) return "alumni";
  const cleaned = input.replace(/[^a-zA-Z0-9]/g, "");
  const suffix = cleaned.slice(-10);
  return suffix || "alumni";
}

function buildFilename(sapId: string, extension: string) {
  const safeSap = sanitizeSapId(sapId);
  return `${safeSap}-${Date.now()}.${extension}`;
}

async function ensureCardDirExists() {
  if (!existsSync(CARD_UPLOAD_DIR)) {
    await mkdir(CARD_UPLOAD_DIR, { recursive: true });
  }
}

async function saveCardImage(file: File, sapId: string) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Invalid file type. Only JPEG, PNG, and GIF images are allowed.");
  }
  if (file.size > MAX_SIZE) {
    throw new Error("File size exceeds 5MB limit.");
  }

  await ensureCardDirExists();
  const extension = (file.name.split(".").pop() || "jpg").toLowerCase();
  const filename = buildFilename(sapId, extension);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(join(CARD_UPLOAD_DIR, filename), buffer);
  return filename;
}

export async function POST(req: Request) {
  try {
    // Authentication check
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const contentType = req.headers.get("content-type") || "";

    // Handle legacy JSON payloads (without file upload)
    if (contentType.includes("application/json")) {
      const body = await req.json();
      const alumniId = Number(body?.alumniId);
      if (!alumniId) return NextResponse.json({ error: "alumniId required" }, { status: 400 });
      
      // Verify alumni exists and user has permission
      const alumniRows = await sql/* sql */`
        SELECT alumniid, sapid, registrationno, personalemail, universityemail, officialemail, contactno
        FROM public.tbl_alumni
        WHERE alumniid = ${alumniId}
        LIMIT 1
      ` as Array<{ alumniid: number; sapid: string | null; registrationno: string | null; personalemail: string | null; universityemail: string | null; officialemail: string | null; contactno: string | null }>;

      if (!alumniRows[0]) {
        return NextResponse.json({ error: "Alumni not found" }, { status: 404 });
      }

      const alumni = alumniRows[0];
      const isAdmin = canModify(session.user);

      // Check if user owns this alumni record or is admin
      if (!isAdmin) {
        const userEmail = session.user.email ? String(session.user.email).toLowerCase().trim() : null;
        const userSapid = (session.user as { sapid?: string | null })?.sapid ? String((session.user as { sapid?: string | null }).sapid).toLowerCase().trim() : null;
        const userRegNo = (session.user as { registrationno?: string | null })?.registrationno ? String((session.user as { registrationno?: string | null }).registrationno).toLowerCase().trim() : null;

        const dbSapid = alumni.sapid ? String(alumni.sapid).toLowerCase().trim() : "";
        const dbRegNo = alumni.registrationno ? String(alumni.registrationno).toLowerCase().trim() : "";
        const dbEmails = [
          alumni.personalemail ? String(alumni.personalemail).toLowerCase().trim() : "",
          alumni.universityemail ? String(alumni.universityemail).toLowerCase().trim() : "",
          alumni.officialemail ? String(alumni.officialemail).toLowerCase().trim() : ""
        ].filter(Boolean);

        const isOwnerBySapid = userSapid && dbSapid && dbSapid === userSapid;
        const isOwnerByRegNo = userRegNo && dbRegNo && dbRegNo === userRegNo;
        const isOwnerByEmail = userEmail && dbEmails.includes(userEmail);
        const isOwner = isOwnerBySapid || isOwnerByRegNo || isOwnerByEmail;

        if (!isOwner) {
          return NextResponse.json({ error: "Forbidden: You don't have permission to apply for this alumni card" }, { status: 403 });
        }
      }

      // Card applications require reachable contact details on the alumni profile
      const hasProfileEmail = Boolean(
        [alumni.personalemail, alumni.officialemail, alumni.universityemail]
          .some((e) => e && String(e).trim()),
      );
      const hasProfileContact = Boolean(String(alumni.contactno ?? "").trim());
      if (!hasProfileEmail || !hasProfileContact) {
        return NextResponse.json(
          { error: "Email and primary contact are required on your profile before applying for the alumni card." },
          { status: 400 }
        );
      }
      const cnicno = String(body?.cnicno || "");
      const cardaddress = String(body?.cardaddress || "");
      const isCollectJson = !cardaddress || cardaddress === "Collect from Campus";
      const deliveryCityJson = isCollectJson
        ? null
        : String((body as { delivery_city?: unknown })?.delivery_city ?? "").trim() || null;
      const deliveryStreetNoJson = isCollectJson
        ? null
        : String((body as { delivery_street_no?: unknown })?.delivery_street_no ?? "").trim() || null;
      const deliverySocietyNameJson = isCollectJson
        ? null
        : String((body as { delivery_society_name?: unknown })?.delivery_society_name ?? "").trim() || null;
      const deliveryHouseNoJson = isCollectJson
        ? null
        : String((body as { delivery_house_no?: unknown })?.delivery_house_no ?? "").trim() || null;
      const cardpicture = String(body?.cardpicture || "profile").slice(0, 50);
      const validityDate = ALUMNI_CARD_VALIDITY_ISO;
      
      // Check if this is a new application (no existing record)
      const existingCard = await sql/* sql */`
        SELECT cardid, status, cnicno, cardaddress, delivery_city, delivery_society_name, delivery_street_no, delivery_house_no
        FROM public.tblcard WHERE alumniid = ${alumniId} LIMIT 1
      ` as Array<{
        cardid: number;
        status: string | null;
        cnicno: string | null;
        cardaddress: string | null;
        delivery_city: string | null;
        delivery_society_name: string | null;
        delivery_street_no: string | null;
        delivery_house_no: string | null;
      }>;
      const isNewApplication = existingCard.length === 0;
      const existingStatus = existingCard[0]?.status ? String(existingCard[0].status) : null;
      const existingIsOnHold = !isNewApplication && existingStatus !== null && existingStatus.trim().toUpperCase() === "ONHOLD";

      // IMPORTANT: Do not mutate card status on any data update except the
      // applicant resubmission of an ON HOLD application (handled below).
      // - New application: status must start at "UnderReview".
      // - Existing application: keep existing status unchanged (ignore any incoming status).
      const status = isNewApplication
        ? "UnderReview"
        : (existingStatus ?? "UnderReview");

      if (status === "Deliver" && (!cardaddress || cardaddress.trim().length < 10)) {
        return NextResponse.json({ error: "Address is required and must be at least 10 characters when delivery is selected" }, { status: 400 });
      }
      if (
        !isCollectJson &&
        (!deliveryCityJson || !deliverySocietyNameJson || !deliveryStreetNoJson || !deliveryHouseNoJson)
      ) {
        return NextResponse.json(
          { error: "City, society name, street number, and house number are required when delivery to address is selected" },
          { status: 400 }
        );
      }

      // Applicant resubmission of an ON HOLD application:
      // save the data update + status transition + history row in ONE transaction.
      // Admin edits and saves with no actual field changes do not transition.
      if (existingIsOnHold && !isAdmin) {
        const changedFields = diffCardFields(existingCard[0] as unknown as Record<string, unknown>, {
          cnicno,
          cardaddress,
          delivery_city: deliveryCityJson,
          delivery_society_name: deliverySocietyNameJson,
          delivery_street_no: deliveryStreetNoJson,
          delivery_house_no: deliveryHouseNoJson,
        }, ["cnicno", "cardaddress", "delivery_city", "delivery_society_name", "delivery_street_no", "delivery_house_no"]);

        if (changedFields.length === 0) {
          return NextResponse.json(
            { cardid: existingCard[0].cardid, unchanged: true, message: "No changes to save" },
            { status: 200 }
          );
        }

        const resubmitted = await sql.begin(async (tx) => {
          await tx/* sql */`
            UPDATE public.tblcard
            SET cnicno = ${cnicno},
                cardaddress = ${cardaddress},
                delivery_city = ${deliveryCityJson},
                delivery_society_name = ${deliverySocietyNameJson},
                delivery_street_no = ${deliveryStreetNoJson},
                delivery_house_no = ${deliveryHouseNoJson},
                validity_date = ${validityDate}
            WHERE alumniid = ${alumniId}
          `;
          await tx/* sql */`
            UPDATE public.tbl_alumni
            SET change_approval = CASE
              WHEN LOWER(COALESCE(change_approval, '')) = 'rejected' THEN NULL
              ELSE change_approval
            END
            WHERE alumniid = ${alumniId}
          `;
          return transitionOnHoldToUnderReview(tx, {
            alumniid: alumniId,
            changedBy: sessionUserId(session),
            changedFields,
          });
        });

        await logAdminAction({
          session,
          req,
          input: {
            action: "alumni_cards.update",
            entityType: "tblcard",
            entityId: existingCard[0].cardid,
            metadata: {
              alumniId,
              sapid: alumni.sapid,
              registrationno: alumni.registrationno,
              resubmitted,
              changedFields: changedFields.map((f) => f.field),
            },
          },
        });

        if (resubmitted) {
          notifyAdminsOfResubmission(alumniId).catch(() => {});
        }

        return NextResponse.json(
          { cardid: existingCard[0].cardid, resubmitted, message: resubmitted ? "Your changes were saved and your application is now Under Review." : "Changes saved." },
          { status: 200 }
        );
      }

      const rows = await sql/* sql */`
        INSERT INTO public.tblcard (alumniid, cnicno, cardaddress, status, cardpicture, card_image, createdat, validity_date, delivery_city, delivery_society_name, delivery_street_no, delivery_house_no)
        VALUES (${alumniId}, ${cnicno}, ${cardaddress}, ${status}, ${cardpicture}, ${cardpicture}, NOW(), ${validityDate}, ${deliveryCityJson}, ${deliverySocietyNameJson}, ${deliveryStreetNoJson}, ${deliveryHouseNoJson})
        ON CONFLICT (alumniid) DO UPDATE
        SET cnicno = EXCLUDED.cnicno,
            cardaddress = EXCLUDED.cardaddress,
            status = public.tblcard.status,
            cardpicture = EXCLUDED.cardpicture,
            card_image = EXCLUDED.card_image,
            createdat = public.tblcard.createdat,
            validity_date = EXCLUDED.validity_date,
            delivery_city = EXCLUDED.delivery_city,
            delivery_society_name = EXCLUDED.delivery_society_name,
            delivery_street_no = EXCLUDED.delivery_street_no,
            delivery_house_no = EXCLUDED.delivery_house_no
        RETURNING cardid`;

      await sql/* sql */`
        UPDATE public.tbl_alumni
        SET change_approval = CASE
          WHEN LOWER(COALESCE(change_approval, '')) = 'rejected' THEN NULL
          ELSE change_approval
        END
        WHERE alumniid = ${alumniId}
      `;
      
      // Send email notification for new applications
      if (isNewApplication) {
        try {
          const alumniData = await sql/* sql */`
            SELECT alumniname, personalemail, officialemail, universityemail
            FROM public.tbl_alumni
            WHERE alumniid = ${alumniId}
            LIMIT 1
          ` as Array<{
            alumniname: string | null;
            personalemail: string | null;
            officialemail: string | null;
            universityemail: string | null;
          }>;
          
          const alumni = alumniData[0];
          if (alumni) {
            const alumniEmail = alumni.personalemail || alumni.officialemail || alumni.universityemail;
            const alumniName = alumni.alumniname || "Alumni";
            
            if (alumniEmail) {
              // Send email asynchronously (don't wait for it to complete)
              sendAlumniCardApplicationReceivedEmail(alumniEmail, alumniName).catch(() => {
              });
            }
          }
        } catch {
          // Don't fail the request if email fails

        }
      }
      
      await logAdminAction({
        session,
        req,
        input: {
          action: isNewApplication ? "alumni_cards.create" : "alumni_cards.update",
          entityType: "tblcard",
          entityId: rows[0]?.cardid ?? alumniId,
          metadata: {
            alumniId,
            sapid: alumni.sapid,
            registrationno: alumni.registrationno,
            isNewApplication,
            status,
            cardaddress,
          },
        },
      });

      return NextResponse.json({ cardid: rows[0]?.cardid }, { status: 201 });
    }

    // Default: handle multipart/form-data with image upload
    const formData = await req.formData();
    const alumniId = Number(formData.get("alumniId"));
    if (!alumniId) return NextResponse.json({ error: "alumniId required" }, { status: 400 });
    
    // Verify alumni exists and user has permission
    const alumniRows = await sql/* sql */`
      SELECT alumniid, sapid, registrationno, personalemail, universityemail, officialemail, contactno
      FROM public.tbl_alumni
      WHERE alumniid = ${alumniId}
      LIMIT 1
    ` as Array<{ alumniid: number; sapid: string | null; registrationno: string | null; personalemail: string | null; universityemail: string | null; officialemail: string | null; contactno: string | null }>;
    
    if (!alumniRows[0]) {
      return NextResponse.json({ error: "Alumni not found" }, { status: 404 });
    }
    
    const alumni = alumniRows[0];
    const isAdmin = canModify(session.user);
    
    // Check if user owns this alumni record or is admin
    if (!isAdmin) {
      const userEmail = session.user.email ? String(session.user.email).toLowerCase().trim() : null;
      const userSapid = (session.user as { sapid?: string | null })?.sapid ? String((session.user as { sapid?: string | null }).sapid).toLowerCase().trim() : null;
      const userRegNo = (session.user as { registrationno?: string | null })?.registrationno ? String((session.user as { registrationno?: string | null }).registrationno).toLowerCase().trim() : null;
      
      const dbSapid = alumni.sapid ? String(alumni.sapid).toLowerCase().trim() : "";
      const dbRegNo = alumni.registrationno ? String(alumni.registrationno).toLowerCase().trim() : "";
      const dbEmails = [
        alumni.personalemail ? String(alumni.personalemail).toLowerCase().trim() : "",
        alumni.universityemail ? String(alumni.universityemail).toLowerCase().trim() : "",
        alumni.officialemail ? String(alumni.officialemail).toLowerCase().trim() : ""
      ].filter(Boolean);
      
      const isOwnerBySapid = userSapid && dbSapid && dbSapid === userSapid;
      const isOwnerByRegNo = userRegNo && dbRegNo && dbRegNo === userRegNo;
      const isOwnerByEmail = userEmail && dbEmails.includes(userEmail);
      const isOwner = isOwnerBySapid || isOwnerByRegNo || isOwnerByEmail;

      if (!isOwner) {
        return NextResponse.json({ error: "Forbidden: You don't have permission to apply for this alumni card" }, { status: 403 });
      }
    }

    // Card applications require reachable contact details on the alumni profile
    const hasProfileEmail = Boolean(
      [alumni.personalemail, alumni.officialemail, alumni.universityemail]
        .some((e) => e && String(e).trim()),
    );
    const hasProfileContact = Boolean(String(alumni.contactno ?? "").trim());
    if (!hasProfileEmail || !hasProfileContact) {
      return NextResponse.json(
        { error: "Email and primary contact are required on your profile before applying for the alumni card." },
        { status: 400 }
      );
    }

    const sapId = String(formData.get("sapId") || "");
    const image = formData.get("image");
    const comment = String(formData.get("comment") || "").trim() || null;
    const cardaddress = String(formData.get("cardaddress") || "").trim() || null;
    const isCollect = !cardaddress || cardaddress === "Collect from Campus";
    const deliveryCity = isCollect
      ? null
      : String(formData.get("delivery_city") || "").trim() || null;
    const deliveryStreetNo = isCollect
      ? null
      : String(formData.get("delivery_street_no") || "").trim() || null;
    const deliverySocietyName = isCollect
      ? null
      : String(formData.get("delivery_society_name") || "").trim() || null;
    const deliveryHouseNo = isCollect
      ? null
      : String(formData.get("delivery_house_no") || "").trim() || null;
    if (!isCollect) {
      if (!cardaddress || cardaddress.length < 10) {
        return NextResponse.json(
          { error: "Home address is required and must be at least 10 characters when delivery is selected" },
          { status: 400 }
        );
      }
      if (!deliveryCity || !deliverySocietyName || !deliveryStreetNo || !deliveryHouseNo) {
        return NextResponse.json(
          { error: "City, society name, street number, and house number are required when delivery to your address is selected" },
          { status: 400 }
        );
      }
    }

    const validityDate = ALUMNI_CARD_VALIDITY_ISO;

    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Profile image is required" }, { status: 400 });
    }

    const storedFilename = await saveCardImage(image, sapId || String(alumniId));

    // Check if this is a new application (no existing record)
    const existingCard = await sql/* sql */`
      SELECT cardid, status, comment, cardaddress, delivery_city, delivery_society_name, delivery_street_no, delivery_house_no, card_image, cardpicture
      FROM public.tblcard WHERE alumniid = ${alumniId} LIMIT 1
    ` as Array<{
      cardid: number;
      status: string | null;
      comment: string | null;
      cardaddress: string | null;
      delivery_city: string | null;
      delivery_society_name: string | null;
      delivery_street_no: string | null;
      delivery_house_no: string | null;
      card_image: string | null;
      cardpicture: string | null;
    }>;
    const isNewApplication = existingCard.length === 0;
    const existingStatus = existingCard[0]?.status ? String(existingCard[0].status) : null;
    const existingIsOnHold = !isNewApplication && existingStatus !== null && existingStatus.trim().toUpperCase() === "ONHOLD";
    if (!isNewApplication && !isCardPictureUpdateAllowed(existingStatus)) {
      return NextResponse.json(
        { error: "Card picture can only be updated when status is Under-review or On-hold." },
        { status: 400 }
      );
    }

    // IMPORTANT: Do not mutate card status on any update except the applicant
    // resubmission of an ON HOLD application (handled below).
    // - New application: status must start at "UnderReview".
    // - Existing application: keep existing status unchanged.
    const status = isNewApplication
      ? "UnderReview"
      : (existingStatus ?? "UnderReview");

    // Applicant resubmission of an ON HOLD application:
    // data update + status transition + history row in ONE transaction.
    if (existingIsOnHold && !isAdmin) {
      const changedFields = diffCardFields(existingCard[0] as unknown as Record<string, unknown>, {
        comment,
        cardaddress,
        delivery_city: deliveryCity,
        delivery_society_name: deliverySocietyName,
        delivery_street_no: deliveryStreetNo,
        delivery_house_no: deliveryHouseNo,
        card_image: storedFilename,
      }, ["comment", "cardaddress", "delivery_city", "delivery_society_name", "delivery_street_no", "delivery_house_no", "card_image"]);

      if (changedFields.length === 0) {
        return NextResponse.json(
          { cardid: existingCard[0].cardid, unchanged: true, message: "No changes to save" },
          { status: 200 }
        );
      }

      const resubmitted = await sql.begin(async (tx) => {
        await tx/* sql */`
          UPDATE public.tblcard
          SET cardpicture = ${storedFilename},
              card_image = ${storedFilename},
              createdat = NOW(),
              comment = ${comment},
              cardaddress = ${cardaddress},
              validity_date = ${validityDate},
              delivery_city = ${deliveryCity},
              delivery_society_name = ${deliverySocietyName},
              delivery_street_no = ${deliveryStreetNo},
              delivery_house_no = ${deliveryHouseNo}
          WHERE alumniid = ${alumniId}
        `;
        await tx/* sql */`
          UPDATE public.tbl_alumni
          SET change_approval = CASE
            WHEN LOWER(COALESCE(change_approval, '')) = 'rejected' THEN NULL
            ELSE change_approval
          END
          WHERE alumniid = ${alumniId}
        `;
        return transitionOnHoldToUnderReview(tx, {
          alumniid: alumniId,
          changedBy: sessionUserId(session),
          changedFields,
        });
      });

      await logAdminAction({
        session,
        req,
        input: {
          action: "alumni_cards.update",
          entityType: "tblcard",
          entityId: existingCard[0].cardid,
          metadata: {
            alumniId,
            sapid: alumni.sapid,
            registrationno: alumni.registrationno,
            resubmitted,
            changedFields: changedFields.map((f) => f.field),
          },
        },
      });

      if (resubmitted) {
        notifyAdminsOfResubmission(alumniId).catch(() => {});
      }

      return NextResponse.json(
        { cardid: existingCard[0].cardid, image: storedFilename, resubmitted, message: resubmitted ? "Your changes were saved and your application is now Under Review." : "Changes saved." },
        { status: 200 }
      );
    }

    // When updating card image, if status is "Onhold", automatically change to "UnderReview"
    const rows = await sql/* sql */`
      INSERT INTO public.tblcard (alumniid, status, cardpicture, card_image, createdat, comment, cardaddress, validity_date, delivery_city, delivery_society_name, delivery_street_no, delivery_house_no)
      VALUES (${alumniId}, ${status}, ${storedFilename}, ${storedFilename}, NOW(), ${comment}, ${cardaddress}, ${validityDate}, ${deliveryCity}, ${deliverySocietyName}, ${deliveryStreetNo}, ${deliveryHouseNo})
      ON CONFLICT (alumniid) DO UPDATE
      SET status = public.tblcard.status,
          cardpicture = EXCLUDED.cardpicture,
          card_image = EXCLUDED.card_image,
          createdat = NOW(),
          comment = EXCLUDED.comment,
          cardaddress = EXCLUDED.cardaddress,
          validity_date = EXCLUDED.validity_date,
          delivery_city = EXCLUDED.delivery_city,
          delivery_society_name = EXCLUDED.delivery_society_name,
          delivery_street_no = EXCLUDED.delivery_street_no,
          delivery_house_no = EXCLUDED.delivery_house_no
      RETURNING cardid`;

    await sql/* sql */`
      UPDATE public.tbl_alumni
      SET change_approval = CASE
        WHEN LOWER(COALESCE(change_approval, '')) = 'rejected' THEN NULL
        ELSE change_approval
      END
      WHERE alumniid = ${alumniId}
    `;
    
    // Send email notification for new applications
    if (isNewApplication) {
      try {
        const alumniData = await sql/* sql */`
          SELECT alumniname, personalemail, officialemail, universityemail
          FROM public.tbl_alumni
          WHERE alumniid = ${alumniId}
          LIMIT 1
        ` as Array<{
          alumniname: string | null;
          personalemail: string | null;
          officialemail: string | null;
          universityemail: string | null;
        }>;
        
        const alumni = alumniData[0];
        if (alumni) {
          const alumniEmail = alumni.personalemail || alumni.officialemail || alumni.universityemail;
          const alumniName = alumni.alumniname || "Alumni";
          
          if (alumniEmail) {
            // Send email asynchronously (don't wait for it to complete)
            sendAlumniCardApplicationReceivedEmail(alumniEmail, alumniName).catch(() => {
            });
          }
        }
      } catch {
        // Don't fail the request if email fails

      }
    }
    
    await logAdminAction({
      session,
      req,
      input: {
        action: isNewApplication ? "alumni_cards.create" : "alumni_cards.update",
        entityType: "tblcard",
        entityId: rows[0]?.cardid ?? alumniId,
        metadata: {
          alumniId,
          sapid: alumni.sapid,
          registrationno: alumni.registrationno,
          isNewApplication,
          status,
          image: storedFilename,
        },
      },
    });

    return NextResponse.json({ cardid: rows[0]?.cardid, image: storedFilename }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create card";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}