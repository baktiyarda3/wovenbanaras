/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { UnifiedAuthFlow } from "./UnifiedAuthFlow";

export const CustomerLoginView: React.FC = () => {
  return <UnifiedAuthFlow initialStep="entry" />;
};

export default CustomerLoginView;
