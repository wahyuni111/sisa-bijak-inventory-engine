import React, { useState } from 'react';
import { Check, Info, Scale, SlidersHorizontal, Utensils, X } from 'lucide-react';
import { IngredientDTO, MenuDTO, RecipeBOMDTO } from '../../types/api';

interface BOMConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  menus: MenuDTO[];
  ingredients: IngredientDTO[];
  boms: RecipeBOMDTO[];
  onUpdateBOM: (bomId: number, newQuantity: number) => Promise<void>;
}

export const BOMConfigModal: React.FC<BOMConfigModalProps> = ({
  isOpen,
  onClose,
  menus,
  ingredients,
  boms,
  onUpdateBOM,
}) => {
  const [selectedMenuId, setSelectedMenuId] = useState<string>(menus[0]?.id || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const activeMenuId = menus.some((m) => m.id === selectedMenuId) ? selectedMenuId : menus[0]?.id || '';
  const selectedMenu = menus.find((m) => m.id === activeMenuId) || menus[0];
  const menuBOMs = boms.filter((b) => b.menu_id === activeMenuId);

  const handleQtyChange = async (bomId: number, val: string) => {
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      await onUpdateBOM(bomId, num);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso-950/70 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-parchment-200 overflow-hidden">
        <div className="p-5 sm:p-6 bg-espresso-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-400/20 border border-gold-400/40 flex items-center justify-center text-gold-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Atur Takaran Resep per Porsi</h3>
              <p className="text-xs text-stone-400">
                Sesuaikan takaran bahan yang dipakai untuk 1 porsi menu agar hitungan belanja akurat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-espresso-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-parchment-50 border-b border-parchment-200 flex items-center gap-2 overflow-x-auto">
          {menus.map((menu) => (
            <button
              key={menu.id}
              type="button"
              onClick={() => setSelectedMenuId(menu.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeMenuId === menu.id
                  ? 'bg-gradient-to-r from-gold-400 to-terracotta-400 text-espresso-950 shadow-sm'
                  : 'bg-white text-stone-700 hover:bg-parchment-100 border border-parchment-200'
              }`}
            >
              {menu.name}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          <div className="flex items-center justify-between pb-2 border-b border-parchment-100">
            <div>
              <h4 className="font-bold text-espresso-900 text-sm flex items-center gap-2">
                <Utensils className="w-4 h-4 text-terracotta-600" />
                Resep: {selectedMenu?.name}
              </h4>
              <p className="text-xs text-stone-500">
                Harga Jual: Rp {selectedMenu?.price.toLocaleString('id-ID')}
              </p>
            </div>
            {savedSuccess && (
              <span className="flex items-center gap-1 text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
                <Check className="w-3.5 h-3.5" /> Takaran Disimpan
              </span>
            )}
          </div>

          <div className="space-y-3">
            {menuBOMs.map((bom) => {
              const ing = ingredients.find((i) => i.id === bom.ingredient_id);
              if (!ing) return null;
              return (
                <div
                  key={bom.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-parchment-50 border border-parchment-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gold-100 flex items-center justify-center text-gold-700">
                      <Scale className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-espresso-900">{ing.name}</p>
                      <p className="text-[11px] text-stone-500">
                        Untuk 1 porsi menu ({ing.unit})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.005"
                      min="0.001"
                      defaultValue={bom.quantity_per_portion}
                      onBlur={(e) => handleQtyChange(bom.id, e.target.value)}
                      className="w-24 text-center font-bold text-sm py-1.5 px-2 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-gold-400"
                    />
                    <span className="text-xs font-bold text-stone-600 uppercase w-10">{ing.unit}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-gold-50 border border-gold-200 text-xs text-gold-900 flex items-start gap-2">
            <Info className="w-4 h-4 text-terracotta-600 shrink-0 mt-0.5" />
            <span>
              Ubah angka takaran lalu klik di luar kotak angka untuk langsung memperbarui hitungan belanja bahan.
            </span>
          </div>
        </div>

        <div className="p-4 bg-parchment-50 border-t border-parchment-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-espresso-900 hover:bg-espresso-800 text-white rounded-xl text-xs font-bold"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
