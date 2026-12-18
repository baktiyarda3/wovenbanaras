/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { UnifiedAuthFlow } from "./UnifiedAuthFlow";

export const ForgotPasswordView: React.FC = () => {
  return <UnifiedAuthFlow initialStep="forgot_password" />;
};

export default ForgotPasswordView;
