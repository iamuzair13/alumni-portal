"use client";

import React from "react";
import { Gift, GraduationCap, Store } from "lucide-react";
import type { ManagementDashboardPayload } from "@/lib/analytics/management-dashboard";
import { AnalyticsCard } from "../AnalyticsCard";
import { ExpandDrawer } from "../ExpandDrawer";
import { MasonryGrid } from "../MasonryGrid";
import { MembershipsCardChart } from "../charts/MembershipsCardChart";
import { DiscountsMerchantsCardChart } from "../charts/DiscountsMerchantsCardChart";
import { ScholarshipsCardChart } from "../charts/ScholarshipsCardChart";
import { staggerDelay } from "../animation/useStaggeredEntrance";
import { useExpandable } from "../hooks/useExpandable";
import { ccPerksSubsection } from "../theme";
import { SectionHeader } from "../SectionHeader";
import { mapCareerBenefits, mapDiscountsMerchants, mapMembershipsPerks, pctOf } from "../data/mapPayloadToCards";
import { MembershipsExpandPanel } from "../panels/MembershipsExpandPanel";
import { DiscountsMerchantsExpandPanel } from "../panels/DiscountsMerchantsExpandPanel";
import { ScholarshipsExpandPanel } from "../panels/ScholarshipsExpandPanel";

const CARD_IDS = {
  memberships: "memberships-perks",
  merchants: "discounts-merchants",
  scholarships: "perks-scholarships",
} as const;

const WIDE_DRAWER_IDS = new Set<string>([
  CARD_IDS.memberships,
  CARD_IDS.merchants,
  CARD_IDS.scholarships,
]);

export function SectionPerks({
  data,
  isLoading,
}: {
  data: ManagementDashboardPayload | undefined;
  isLoading: boolean;
}) {
  const { activeId, open, close } = useExpandable();
  const memberships = mapMembershipsPerks(data);
  const discounts = mapDiscountsMerchants(data);
  const career = mapCareerBenefits(data);

  const discountSummary =
    discounts.merchantCount > 0
      ? `${discounts.activeMerchants} active · ${discounts.merchantCount - discounts.activeMerchants} expired`
      : "No merchants added yet";

  const drawers: Record<string, { title: string; content: React.ReactNode }> = {
    [CARD_IDS.memberships]: {
      title: "Memberships & Perks",
      content: <MembershipsExpandPanel data={data} isLoading={isLoading} />,
    },
    [CARD_IDS.merchants]: {
      title: "Discounts & Merchants",
      content: <DiscountsMerchantsExpandPanel data={data} isLoading={isLoading} />,
    },
    [CARD_IDS.scholarships]: {
      title: "Scholarships",
      content: <ScholarshipsExpandPanel data={data} isLoading={isLoading} />,
    },
  };

  const active = activeId ? drawers[activeId] : null;
  const perksTotal = memberships.totalApproved;

  const share = (part: number, whole: number, label: string) => {
    const v = pctOf(part, whole);
    return v == null ? null : { value: v, label };
  };

  const pcts = {
    memberships: share(memberships.totalApproved, memberships.total, "approved"),
    merchants: share(discounts.activeMerchants, discounts.merchantCount, "active"),
    scholarships: share(career.scholarshipsApproved, career.scholarshipsApplied, "approved"),
  };

  return (
    <>
      <section aria-label="Perks & Benefits" className={ccPerksSubsection}>
        <SectionHeader title="Perks" accent="violet" count={3} />
        <MasonryGrid columns="default" layout="uniform" className="gap-2">
          <AnalyticsCard
            id={CARD_IDS.memberships}
            title="Memberships & Perks"
            icon={Gift}
            accent="violet"
            variant="premium"
            primaryValue={perksTotal}
            secondaryLabel=""
            pct={pcts.memberships}
            masonrySize="md"
            chartFill
            delay={staggerDelay(0, 0.16)}
            onExpand={open}
            chart={
              <MembershipsCardChart
                gymApproved={memberships.gymApproved}
                gymApplied={memberships.gymApplied}
                poolApproved={memberships.poolApproved}
                poolApplied={memberships.poolApplied}
                qalanderApproved={memberships.qalanderApproved}
                qalanderApplied={memberships.qalanderApplied}
              />
            }
          />
          <AnalyticsCard
            id={CARD_IDS.merchants}
            title="Discounts & Merchants"
            icon={Store}
            accent="violet"
            variant="premium"
            primaryValue={discounts.total}
            secondaryLabel={discountSummary}
            pct={pcts.merchants}
            masonrySize="md"
            chartFill
            delay={staggerDelay(1, 0.16)}
            onExpand={open}
            chart={
              <DiscountsMerchantsCardChart
                categories={discounts.categories}
                total={discounts.total}
                activeMerchants={discounts.activeMerchants}
                merchantCount={discounts.merchantCount}
              />
            }
          />
          <AnalyticsCard
            id={CARD_IDS.scholarships}
            title="Scholarships"
            icon={GraduationCap}
            accent="violet"
            variant="premium"
            primaryValue={career.scholarshipsApproved}
            secondaryLabel=""
            pct={pcts.scholarships}
            masonrySize="lg"
            chartFill
            delay={staggerDelay(2, 0.16)}
            emptyIdle={career.scholarshipsApproved === 0 && career.scholarshipsApplied === 0}
            onExpand={open}
            chart={
              <ScholarshipsCardChart
                rows={career.scholarshipRows}
                total={career.scholarshipsApproved}
              />
            }
          />
        </MasonryGrid>
      </section>

      <ExpandDrawer
        open={!!active}
        title={active?.title ?? ""}
        onClose={close}
        accent="violet"
        maxWidthClass={activeId && WIDE_DRAWER_IDS.has(activeId) ? "max-w-5xl" : "max-w-3xl"}
      >
        {active?.content}
      </ExpandDrawer>
    </>
  );
}
