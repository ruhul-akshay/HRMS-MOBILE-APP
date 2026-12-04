import React, { useState } from 'react';
import { Tag, Plus, Trash2, CheckCircle2, XCircle, Percent, DollarSign } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { PromoCode } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';

interface PromoCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  promoCodes: PromoCode[];
  onCreatePromo: (data: Partial<PromoCode>) => Promise<void>;
  onToggleStatus: (id: string) => Promise<void>;
  onDeletePromo?: (id: string) => Promise<void>;
}

export const PromoCodeModal: React.FC<PromoCodeModalProps> = ({
  isOpen,
  onClose,
  promoCodes,
  onCreatePromo,
  onToggleStatus,
  onDeletePromo,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('percent');
  const [discountValue, setDiscountValue] = useState('20');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [minPurchaseAmount, setMinPurchaseAmount] = useState('0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Promo code is required.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onCreatePromo({
        code: code.trim().toUpperCase(),
        description: description.trim(),
        discountType,
        discountValue: Number(discountValue) || 10,
        maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
        minPurchaseAmount: Number(minPurchaseAmount) || 0,
        isActive: true,
      });

      setCode('');
      setDescription('');
      setShowCreate(false);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to create promo code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Promotional Discount Codes"
      description="Manage promotional coupons and vouchers for tenant subscription onboarding."
      size="xl"
    >
      <div className="space-y-4">
        {/* Create Toggle Header */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {promoCodes.length} Promo Codes Configured
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCreate(!showCreate)}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            {showCreate ? 'Close Form' : 'New Promo Code'}
          </Button>
        </div>

        {/* Create Promo Code Inline Form */}
        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Coupon Code
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. DIWALI2026"
                  className="w-full px-3 py-1.5 text-xs font-mono uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as any)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Value ({discountType === 'percent' ? '%' : '₹'})
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description / Campaign
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Special festival discount for growth businesses"
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Min Purchase Amount (₹)
                </label>
                <input
                  type="number"
                  value={minPurchaseAmount}
                  onChange={(e) => setMinPurchaseAmount(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                size="sm"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Publish Promo Code'}
              </Button>
            </div>
          </form>
        )}

        {/* Promo Codes List */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
          {promoCodes.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-400">
              No promotional coupon codes available. Click &quot;New Promo Code&quot; to create one.
            </p>
          ) : (
            promoCodes.map((promo) => (
              <div
                key={promo._id || promo.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs shrink-0">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">
                        {promo.code}
                      </span>
                      <Badge variant={promo.discountType === 'percent' ? 'purple' : 'success'} size="sm">
                        {promo.discountType === 'percent'
                          ? `${promo.discountValue}% OFF`
                          : `${formatCurrency(promo.discountValue)} OFF`}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {promo.description || 'Active promotional discount code'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggleStatus(promo._id || promo.id || '')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                      promo.isActive
                        ? 'text-slate-600 border-slate-200 hover:bg-slate-50'
                        : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                    }`}
                  >
                    {promo.isActive ? 'Active' : 'Disabled'}
                  </button>

                  {onDeletePromo && (
                    <button
                      onClick={() => onDeletePromo(promo._id || promo.id || '')}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
};
