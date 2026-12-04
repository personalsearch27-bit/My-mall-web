/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { MallProvider, useMall } from './context/MallContext';
import { MallNavbar } from './components/MallNavbar';
import { MallEntranceStage } from './components/MallEntranceStage';
import { UnifiedShopView } from './components/UnifiedShopView';
import { CartDrawer } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { ProfileModal } from './components/ProfileModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { StoreConciergeChat } from './components/StoreConciergeChat';
import { ThreadTheoryStore } from './stores/thread-theory/ThreadTheoryStore';
import { SoleDistrictStore } from './stores/sole-district/SoleDistrictStore';
import { FormFableStore } from './stores/form-fable/FormFableStore';
import { LevelUpStore } from './stores/level-up/LevelUpStore';

const ToastBanner: React.FC = () => {
  const { toastMessage, setIsCartOpen } = useMall();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="fixed top-[72px] right-5 z-50 flex items-center gap-3 rounded-lg border border-[#d4af7a]/35 bg-[#0e0e12]/96 px-4 py-3 text-xs font-medium text-[#f5f2eb] shadow-2xl"
        >
          <Check className="w-4 h-4 text-[#d4af7a] shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="ml-1 underline underline-offset-2 text-[#d4af7a] hover:text-[#f5f2eb] cursor-pointer"
          >
            View Bag
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const MallShell: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0b0b0e] text-[#f5f2eb]">
      <MallNavbar />

      <Routes>
        <Route path="/" element={<MallEntranceStage />} />
        <Route path="/shop" element={<UnifiedShopView />} />
        <Route path="/store/thread-theory" element={<ThreadTheoryStore />} />
        <Route path="/store/sole-district" element={<SoleDistrictStore />} />
        <Route path="/store/form-fable" element={<FormFableStore />} />
        <Route path="/store/level-up" element={<LevelUpStore />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <CartDrawer />
      <SearchModal />
      <ProfileModal />
      <ProductDetailModal />
      <StoreConciergeChat />
      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <HashRouter>
      <MallProvider>
        <MallShell />
      </MallProvider>
    </HashRouter>
  );
}
