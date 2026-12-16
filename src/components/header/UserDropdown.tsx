"use client";
import React, { useState, useMemo } from "react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCurrentUserImage } from "@/app/queries/alumni-profile";
import { uploadsImageUrl } from "@/lib/uploadsImageUrl";

const PLACEHOLDER_AVATAR = "/images/person.jpg";
const failedAvatarUrls = new Set<string>();

export default function UserDropdown({ inline = false, onDark = false }: { inline?: boolean; onDark?: boolean }) {
  const { data: session, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [openUpwards, setOpenUpwards] = useState(false);
  const [avatarFallbackTick, setAvatarFallbackTick] = useState(0);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const router = useRouter();

  const t = String(((session?.user ?? {}) as { type?: string }).type || "").toLowerCase();
  const isAlumni = t === "alumni";
  const isAdminUser = t === "admin" || t === "viewer" || t === "superadmin";

  const roleBadge = (() => {
    if (t === "superadmin") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold leading-none text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
          <span className="h-1.5 w-1.5 rounded-full bg-purple-500"></span>
          Super Admin
        </span>
      );
    }
    if (t === "admin" || t === "staff") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold leading-none text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
          Admin
        </span>
      );
    }
    if (t === "viewer" || t === "user") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold leading-none text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          <span className="h-1.5 w-1.5 rounded-full bg-gray-500"></span>
          Viewer
        </span>
      );
    }
    if (isAlumni) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-success-100 px-2 py-0.5 text-[10px] font-semibold leading-none text-success-700 dark:bg-success-900/30 dark:text-success-300">
          <span className="h-1.5 w-1.5 rounded-full bg-success-500"></span>
          Alumni
        </span>
      );
    }
    return null;
  })();

  const { data: userImageData } = useCurrentUserImage((isAlumni || isAdminUser) && status === "authenticated");

  const resolvedUserImagePath = useMemo(() => {
    if (!(isAlumni || isAdminUser) || !userImageData?.image) return null;

    let imagePath = userImageData.image.trim();
    if (!imagePath) return null;

    imagePath = imagePath.replace(/\/tumbnail\//g, "/");
    imagePath = imagePath.replace(/\/alumni-images\/thumbnail\//g, "/");
    imagePath = imagePath.replace(/\/alumni-images\/card\//g, "/");

    if (!imagePath.startsWith("http://") && !imagePath.startsWith("https://")) {
      if (!imagePath.startsWith("/") && !imagePath.includes("/")) {
        imagePath = uploadsImageUrl(imagePath);
      } else if (/^\/images\/[^/]+$/u.test(imagePath)) {
        imagePath = uploadsImageUrl(imagePath);
      } else if (!imagePath.startsWith("/")) {
        imagePath = `/${imagePath}`;
      }
    }

    return imagePath;
  }, [isAlumni, isAdminUser, userImageData?.image]);

  const avatarSrc = useMemo(() => {
    if (resolvedUserImagePath && !failedAvatarUrls.has(resolvedUserImagePath)) {
      return resolvedUserImagePath;
    }

    const sessionImage = session?.user?.image;
    if (sessionImage && sessionImage.includes("googleusercontent")) {
      return sessionImage;
    }

    return PLACEHOLDER_AVATAR;
  }, [resolvedUserImagePath, session?.user?.image, avatarFallbackTick]);

function toggleDropdown(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
  e.stopPropagation();
  setIsOpen((prev) => {
    const next = !prev;
    if (next) {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setOpenUpwards(spaceBelow < 320);
      }
    }
    return next;
  });
}

  function closeDropdown() {
    setIsOpen(false);
  }

  const displayEmail = (() => {
    const e = String(session?.user?.email || "").trim();
    return e.includes("@") ? e : "";
  })();

  if (inline) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatarSrc}
              alt="User"
              width={44}
              height={44}
              className="h-full w-full object-cover"
              onError={() => {
                if (resolvedUserImagePath && !failedAvatarUrls.has(resolvedUserImagePath)) {
                  failedAvatarUrls.add(resolvedUserImagePath);
                  setAvatarFallbackTick((tick) => tick + 1);
                }
              }}
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-theme-sm font-medium text-accent-600 dark:text-success-200">
              {status === "loading" ? "Loading" : session?.user?.name || "User"}
            </span>
            {displayEmail ? (
              <span className="block truncate text-theme-xs text-gray-500 dark:text-gray-400">
                {displayEmail}
              </span>
            ) : null}
            <span className="mt-1 inline-block">{roleBadge}</span>
          </span>
        </div>
        {!isAlumni && (
          <button
            type="button"
            onClick={() => router.push("/profile")}
            className="flex w-full items-center justify-center rounded-lg border border-gray-200 px-3 py-2 text-theme-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Edit profile
          </button>
        )}
        <button
          type="button"
          onClick={async () => {
            await signOut({ redirect: false });
            window.location.href = "/signin";
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-error-50 px-3 py-2.5 text-theme-sm font-medium text-error-700 hover:bg-error-100 dark:bg-error-900/20 dark:text-error-300 dark:hover:bg-error-900/30"
        >
          <svg
            className="fill-current"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M15.1007 19.247C14.6865 19.247 14.3507 18.9112 14.3507 18.497L14.3507 14.245H12.8507V18.497C12.8507 19.7396 13.8581 20.747 15.1007 20.747H18.5007C19.7434 20.747 20.7507 19.7396 20.7507 18.497L20.7507 5.49609C20.7507 4.25345 19.7433 3.24609 18.5007 3.24609H15.1007C13.8581 3.24609 12.8507 4.25345 12.8507 5.49609V9.74501L14.3507 9.74501V5.49609C14.3507 5.08188 14.6865 4.74609 15.1007 4.74609L18.5007 4.74609C18.9149 4.74609 19.2507 5.08188 19.2507 5.49609L19.2507 18.497C19.2507 18.9112 19.2507 19.247 18.5007 19.247H15.1007ZM3.25073 11.9984C3.25073 12.2144 3.34204 12.4091 3.48817 12.546L8.09483 17.1556C8.38763 17.4485 8.86251 17.4487 9.15549 17.1559C9.44848 16.8631 9.44863 16.3882 9.15583 16.0952L5.81116 12.7484L16.0007 12.7484C16.4149 12.7484 16.7507 12.4127 16.7507 11.9984C16.7507 11.5842 16.4149 11.2484 16.0007 11.2484L5.81528 11.2484L9.15585 7.90554C9.44864 7.61255 9.44847 7.13767 9.15547 6.84488C8.86248 6.55209 8.3876 6.55226 8.09481 6.84525L3.52309 11.4202C3.35673 11.5577 3.25073 11.7657 3.25073 11.9984Z"
            />
          </svg>
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="relative overflow-visible">
      <button
        ref={buttonRef}
        onClick={toggleDropdown}
        className={`dropdown-toggle flex items-center rounded-xl px-2 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 ${
          onDark
            ? "text-white hover:bg-white/10 focus-visible:ring-white/40"
            : "text-accent-600 hover:bg-gray-100 focus-visible:ring-[accent-500]/20 dark:text-success-200 dark:hover:bg-gray-800 dark:focus-visible:ring-success-400/30"
        }`}
      >
        <span className={`mr-3 h-11 w-11 overflow-hidden rounded-full border bg-gray-50 dark:bg-gray-800 ${onDark ? "border-white/25" : "border-gray-200 dark:border-gray-700"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarSrc}
            alt="User"
            width={44}
            height={44}
            className="h-full w-full object-cover"
            onError={() => {
              if (resolvedUserImagePath && !failedAvatarUrls.has(resolvedUserImagePath)) {
                failedAvatarUrls.add(resolvedUserImagePath);
                setAvatarFallbackTick((tick) => tick + 1);
              }
            }}
          />
        </span>

        <span className="mr-1 flex flex-col items-start">
          <span className={`block text-theme-sm font-medium ${onDark ? "text-white" : "text-accent-600 dark:text-success-200"}`}>
            {status === "loading" ? "Loading" : session?.user?.name || "User"}
          </span>
          {roleBadge}
        </span>

        <svg
          className={`transition-transform duration-200 ${
            onDark ? "text-emerald-200" : "text-accent-600 dark:text-success-200"
          } ${isOpen ? "rotate-180" : ""}`}
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        anchorRef={buttonRef}
        openUpwards={openUpwards}
        className="flex w-[260px] flex-col rounded-2xl border border-gray-200/80 bg-white p-3 shadow-lg dark:border-gray-700 dark:bg-gray-900"
      >
        <div>
          <span className="block text-theme-sm font-medium text-gray-700 dark:text-gray-200">
            {status === "loading" ? "Loading" : session?.user?.name || "User"}
          </span>
          <span className="mt-0.5 block text-theme-xs text-gray-500 dark:text-gray-400">
            {status === "loading" ? "" : session?.user?.email || ""}
          </span>
          {roleBadge && (
            <span className="mt-1.5 block">{roleBadge}</span>
          )}
        </div>

        <ul className="flex flex-col gap-1 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
          {!isAlumni && (
            <li>
              <DropdownItem
                onItemClick={() => { closeDropdown(); router.push("/profile"); }}
                tag="button"
                className="group flex items-center gap-3 rounded-lg px-3 py-2 text-theme-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <svg
                  className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-300 dark:group-hover:fill-white"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 3.5C7.30558 3.5 3.5 7.30558 3.5 12C3.5 14.1526 4.3002 16.1184 5.61936 17.616C6.17279 15.3096 8.24852 13.5955 10.7246 13.5955H13.2746C15.7509 13.5955 17.8268 15.31 18.38 17.6167C19.6996 16.119 20.5 14.153 20.5 12C20.5 7.30558 16.6944 3.5 12 3.5ZM17.0246 18.8566V18.8455C17.0246 16.7744 15.3457 15.0955 13.2746 15.0955H10.7246C8.65354 15.0955 6.97461 16.7744 6.97461 18.8455V18.856C8.38223 19.8895 10.1198 20.5 12 20.5C13.8798 20.5 15.6171 19.8898 17.0246 18.8566ZM2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12ZM11.9991 7.25C10.8847 7.25 9.98126 8.15342 9.98126 9.26784C9.98126 10.3823 10.8847 11.2857 11.9991 11.2857C13.1135 11.2857 14.0169 10.3823 14.0169 9.26784C14.0169 8.15342 13.1135 7.25 11.9991 7.25ZM8.48126 9.26784C8.48126 7.32499 10.0563 5.75 11.9991 5.75C13.9419 5.75 15.5169 7.32499 15.5169 9.26784C15.5169 11.2107 13.9419 12.7857 11.9991 12.7857C10.0563 12.7857 8.48126 11.2107 8.48126 9.26784Z"
                    fill=""
                  />
                </svg>
                Edit profile
              </DropdownItem>
            </li>
          )}
        </ul>
        <button
          type="button"
          onClick={async () => {
            setIsOpen(false);
            await signOut({ redirect: false });
            window.location.href = "/signin";
          }}
          className="group mt-3 flex items-center gap-3 rounded-lg px-3 py-2 text-theme-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <svg
            className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-300 dark:group-hover:fill-white"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M15.1007 19.247C14.6865 19.247 14.3507 18.9112 14.3507 18.497L14.3507 14.245H12.8507V18.497C12.8507 19.7396 13.8581 20.747 15.1007 20.747H18.5007C19.7434 20.747 20.7507 19.7396 20.7507 18.497L20.7507 5.49609C20.7507 4.25345 19.7433 3.24609 18.5007 3.24609H15.1007C13.8581 3.24609 12.8507 4.25345 12.8507 5.49609V9.74501L14.3507 9.74501V5.49609C14.3507 5.08188 14.6865 4.74609 15.1007 4.74609L18.5007 4.74609C18.9149 4.74609 19.2507 5.08188 19.2507 5.49609L19.2507 18.497C19.2507 18.9112 18.9149 19.247 18.5007 19.247H15.1007ZM3.25073 11.9984C3.25073 12.2144 3.34204 12.4091 3.48817 12.546L8.09483 17.1556C8.38763 17.4485 8.86251 17.4487 9.15549 17.1559C9.44848 16.8631 9.44863 16.3882 9.15583 16.0952L5.81116 12.7484L16.0007 12.7484C16.4149 12.7484 16.7507 12.4127 16.7507 11.9984C16.7507 11.5842 16.4149 11.2484 16.0007 11.2484L5.81528 11.2484L9.15585 7.90554C9.44864 7.61255 9.44847 7.13767 9.15547 6.84488C8.86248 6.55209 8.3876 6.55226 8.09481 6.84525L3.52309 11.4202C3.35673 11.5577 3.25073 11.7657 3.25073 11.9984Z"
              fill=""
            />
          </svg>
          Sign out
        </button>
      </Dropdown>
    </div>
  );
}

export function shouldShowEditProfile(type?: string | null): boolean {
  const t = String(type || "").toLowerCase();
  return t !== "alumni";
}
