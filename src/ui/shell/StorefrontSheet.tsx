import {
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  PAID_BOOSTER_DAILY_CAP_MINUTES,
  STORE_CATALOGUE,
  STORE_TABS,
  formatUsdPrice,
  type StoreCategoryId,
  type StoreProductDefinition,
} from '../../data/storeCatalogue';
import {trackAnalyticsEvent} from '../../services/analyticsService';
import {
  EMPTY_ENTITLEMENTS,
  detectBillingAdapter,
  fetchServerVerifiedEntitlements,
  requestStorePurchase,
  restoreServerVerifiedPurchases,
  type EntitlementSnapshot,
} from '../../services/billingService';
import {ActionButton} from '../components/ActionButton';
import {
  BackgroundPreviewSvg,
  CookiePreviewSvg,
} from '../components/AppearancePreviews';
import {BottomSheet} from '../components/BottomSheet';
import {useCommunity} from '../context/CommunityContext';

interface StorefrontSheetProps {
  open: boolean;
  onClose: () => void;
}

function getPurchaseKindLabel(kind: StoreProductDefinition['purchaseKind']): string {
  if (kind === 'permanent') return 'Permanent Unlock';
  if (kind === 'one_time_bundle') return 'One-Time Bundle';
  return 'Capped Consumable';
}

export function StorefrontSheet({open, onClose}: StorefrontSheetProps) {
  const {user} = useCommunity();
  const [activeTab, setActiveTab] = useState<StoreCategoryId>('featured');
  const [selectedProduct, setSelectedProduct] =
    useState<StoreProductDefinition | null>(null);
  const [entitlements, setEntitlements] =
    useState<EntitlementSnapshot>(EMPTY_ENTITLEMENTS);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const adapter = useMemo(() => detectBillingAdapter(), []);

  useEffect(() => {
    if (!open || !user?.uid) return;
    let active = true;
    void fetchServerVerifiedEntitlements(user.uid).then((snap) => {
      if (active) setEntitlements(snap);
    });
    return () => {
      active = false;
    };
  }, [open, user?.uid]);

  useEffect(() => {
    if (!open) return;
    trackAnalyticsEvent('store_category_viewed', {category: activeTab});
  }, [open, activeTab]);

  const filteredProducts = useMemo(() => {
    if (activeTab === 'featured') {
      return STORE_CATALOGUE.filter((item) => item.featured);
    }
    if (activeTab === 'owned') {
      return STORE_CATALOGUE.filter(
        (item) =>
          entitlements.ownedProductIds.includes(item.id) ||
          (entitlements.consumableBalances[item.id] ?? 0) > 0,
      );
    }
    return STORE_CATALOGUE.filter((item) => item.category === activeTab);
  }, [activeTab, entitlements]);

  const handleRestore = async () => {
    setRestoreBusy(true);
    setStatusNotice(null);
    trackAnalyticsEvent('store_restore_requested', {
      signedIn: Boolean(user?.uid),
    });
    try {
      const res = await restoreServerVerifiedPurchases(user?.uid ?? null);
      setEntitlements(res.entitlements);
      setStatusNotice(res.message);
    } finally {
      setRestoreBusy(false);
    }
  };

  const handlePreviewPurchase = async (product: StoreProductDefinition) => {
    const res = await requestStorePurchase({
      productId: product.id,
      uid: user?.uid ?? null,
      entitlements,
    });
    setStatusNotice(res.message);
  };

  return (
    <>
      <BottomSheet
        open={open}
        title="Bakery Store"
        onClose={() => {
          setSelectedProduct(null);
          setStatusNotice(null);
          onClose();
        }}
      >
        {/* Billing Rail & Fair-Play Header */}
        <div className="toy-card space-y-2.5 rounded-2xl bg-[#FFFDF7] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#3B2114]">
                Fair-Play Cosmetics &amp; Capped Boosters
              </p>
              <p className="text-xs font-semibold text-[#6E4731]">
                {adapter.providerDisplayName} &middot;{' '}
                {adapter.isLive ? 'Live' : 'Preview Mode (No Charges)'}
              </p>
            </div>

            <ActionButton
              variant="secondary"
              disabled={restoreBusy}
              onClick={() => void handleRestore()}
              className="shrink-0 px-3 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${restoreBusy ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Restore Purchases
            </ActionButton>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#DFC7A0] bg-[#F4E4C8]/75 p-2.5 text-xs font-semibold text-[#5C3118]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0A6B43]"
              aria-hidden="true"
            />
            <p>
              100% of core Cookie Clicker gameplay stays free. No loot boxes, no
              energy paywalls, and paid boosters never count toward Bakeoff or
              Aura leaderboards (daily cap: {PAID_BOOSTER_DAILY_CAP_MINUTES} min).
            </p>
          </div>

          {statusNotice && (
            <p
              role="status"
              className="rounded-xl border-2 border-[#D98200] bg-[#FFF5D6] px-3 py-2 text-xs font-bold text-[#5C3118]"
            >
              {statusNotice}
            </p>
          )}
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Store categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {STORE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-12 shrink-0 whitespace-nowrap rounded-xl border-2 px-3 py-2 font-display text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B2114] ${
                  active
                    ? 'border-[#3B2114] bg-[#3B2114] text-[#FFF8EB]'
                    : 'border-[#D4BA92] bg-[#FFF8EB] text-[#3B2114] hover:bg-[#F4E4C8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="toy-card space-y-2 rounded-2xl p-6 text-center">
            <ShoppingBag
              className="mx-auto h-8 w-8 text-[#6E4731]"
              aria-hidden="true"
            />
            <p className="font-display text-base font-bold text-[#3B2114]">
              No Owned Store Items Yet
            </p>
            <p className="text-xs font-semibold text-[#6E4731]">
              Permanent skins, bakery decorations, and booster tokens verified
              on your account will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredProducts.map((product) => {
              const isOwned = entitlements.ownedProductIds.includes(product.id);
              const tokenBalance =
                entitlements.consumableBalances[product.id] ?? 0;

              return (
                <article
                  key={product.id}
                  className="toy-card flex flex-col justify-between gap-3 rounded-2xl p-3"
                >
                  <div className="space-y-2.5">
                    {/* Visual Preview Header */}
                    <div
                      className="flex h-24 items-center justify-center rounded-xl border-2 border-[#3B2114]/20"
                      style={{
                        background: `linear-gradient(135deg, ${product.swatchGradient[0]}, ${product.swatchGradient[1]})`,
                      }}
                    >
                      {product.previewCookieStyleId ? (
                        <CookiePreviewSvg
                          styleId={product.previewCookieStyleId}
                          className="h-16 w-16 drop-shadow-sm"
                        />
                      ) : product.previewBackgroundThemeId ? (
                        <div className="h-16 w-28 overflow-hidden rounded-xl border-2 border-[#3B2114]">
                          <BackgroundPreviewSvg
                            themeId={product.previewBackgroundThemeId}
                            className="h-full w-full"
                          />
                        </div>
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] text-[#3B2114] shadow-[0_3px_0_#3B2114]">
                          <Sparkles className="h-7 w-7" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-[#6E4731]">
                        {getPurchaseKindLabel(product.purchaseKind)} &middot;{' '}
                        <span className="font-mono tabular-nums text-[#3B2114]">
                          {formatUsdPrice(product.hypothesisPriceUsdCents)}
                        </span>
                        {!adapter.isLive && ' (Est.)'}
                      </p>
                      <h3 className="mt-0.5 font-display text-sm font-bold text-[#3B2114]">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs leading-snug font-semibold text-[#5C3118]">
                        {product.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {isOwned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0A6B43]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Owned
                      </span>
                    ) : tokenBalance > 0 ? (
                      <span className="font-mono text-xs font-bold text-[#0A6B43]">
                        Owned: {tokenBalance}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-[#6E4731]">
                        {product.contents.length} item
                        {product.contents.length === 1 ? '' : 's'}
                      </span>
                    )}

                    <ActionButton
                      variant={isOwned ? 'secondary' : 'golden'}
                      onClick={() => {
                        trackAnalyticsEvent('store_item_inspected', {
                          productId: product.id,
                          category: product.category,
                        });
                        setSelectedProduct(product);
                      }}
                      className="px-3 text-xs"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                      Inspect
                    </ActionButton>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </BottomSheet>

      {/* Item Detail Modal */}
      <BottomSheet
        open={Boolean(selectedProduct)}
        title={selectedProduct?.name ?? 'Item Details'}
        onClose={() => setSelectedProduct(null)}
      >
        {selectedProduct && (
          <div className="space-y-3">
            <div
              className="flex h-32 items-center justify-center rounded-2xl border-2 border-[#3B2114]"
              style={{
                background: `linear-gradient(135deg, ${selectedProduct.swatchGradient[0]}, ${selectedProduct.swatchGradient[1]})`,
              }}
            >
              {selectedProduct.previewCookieStyleId ? (
                <CookiePreviewSvg
                  styleId={selectedProduct.previewCookieStyleId}
                  className="h-24 w-24"
                />
              ) : selectedProduct.previewBackgroundThemeId ? (
                <div className="h-24 w-40 overflow-hidden rounded-xl border-2 border-[#3B2114]">
                  <BackgroundPreviewSvg
                    themeId={selectedProduct.previewBackgroundThemeId}
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#3B2114] bg-[#FFF8EB] text-[#3B2114] shadow-[0_3px_0_#3B2114]">
                  <Sparkles className="h-8 w-8" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="toy-card space-y-2 rounded-2xl p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-[#6E4731]">
                  {getPurchaseKindLabel(selectedProduct.purchaseKind)}
                </span>
                <span className="font-mono tabular-nums text-base font-extrabold text-[#3B2114]">
                  {formatUsdPrice(selectedProduct.hypothesisPriceUsdCents)}
                  {!adapter.isLive && ' (Hypothesis)'}
                </span>
              </div>
              <p className="text-xs leading-relaxed font-semibold text-[#5C3118]">
                {selectedProduct.description}
              </p>
            </div>

            <div className="toy-card space-y-1.5 rounded-2xl p-3.5">
              <h4 className="font-display text-xs font-bold text-[#3B2114]">
                Exact Included Contents
              </h4>
              <ul className="list-disc space-y-1 pl-4 text-xs font-semibold text-[#5C3118]">
                {selectedProduct.contents.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#0A6B43]/35 bg-[#E5FAEF] p-3 text-xs font-semibold text-[#0A6B43]">
              <p>
                <strong>Fair-Play Guarantee:</strong>{' '}
                {selectedProduct.fairPlayNote}
              </p>
              {selectedProduct.seasonalArchiveNote && (
                <p className="mt-1">{selectedProduct.seasonalArchiveNote}</p>
              )}
            </div>

            <ActionButton
              variant="golden"
              className="w-full"
              onClick={() => void handlePreviewPurchase(selectedProduct)}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {adapter.isLive
                ? `Purchase · ${formatUsdPrice(selectedProduct.hypothesisPriceUsdCents)}`
                : 'Preview Only — Live Billing Pending Stage 5 Approval'}
            </ActionButton>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
