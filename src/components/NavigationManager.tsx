/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useResponsive } from "../core/design-system/tokens";
import { useApp } from "../core/providers/AppContext";
import { loyaltyAPI } from "../core/services/apiClient";
import { DesktopHeaderNavigation } from "./DesktopHeaderNavigation";
import { MobileDrawerNavigation } from "./MobileDrawerNavigation";
import { MobileBottomNavigation } from "./MobileBottomNavigation";
import { SearchOverlay } from "./SearchOverlay";
import { CompareOverlay } from "./CompareOverlay";
import { Breadcrumbs } from "./Breadcrumbs";

export const NavigationManager: React.FC = () => {
  const { isMobile } = useResponsive();
  const { user, cmsNavigation } = useApp();
  const [userWallet, setUserWallet] = useState<any>(null);

  useEffect(() => {
    if (!user || !user.uid) {
      setUserWallet(null);
      return;
    }
    loyaltyAPI.getAccount()
      .then((wallet: any) => setUserWallet(wallet || null))
      .catch(err => console.error("Error fetching points:", err));
  }, [user]);

  return (
    <>
      {/* Global Systems */}
      <SearchOverlay />
      <CompareOverlay />
      
      {isMobile ? (
        <>
          <MobileDrawerNavigation userWallet={userWallet} />
          <MobileBottomNavigation />
        </>
      ) : (
        <>
          <DesktopHeaderNavigation />
          {/* Breadcrumbs below the fixed/sticky header */}
          <Breadcrumbs />
        </>
      )}
    </>
  );
};

export default NavigationManager;
