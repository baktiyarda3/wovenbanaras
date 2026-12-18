/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { UnifiedAuthFlow } from "./UnifiedAuthFlow";

export const CustomerRegisterView: React.FC = () => {
  return <UnifiedAuthFlow initialStep="email_signup" />;
};

export default CustomerRegisterView;
