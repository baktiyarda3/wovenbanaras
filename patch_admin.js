const fs = require('fs');
let content = fs.readFileSync('src/admin/login/AdminLoginView.tsx', 'utf8');

content = content.replace(
  /const handleSubmit = \(e: React\.FormEvent\) => \{[\s\S]*?\}, 800\);\n  \};/,
  `const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter valid administrative credentials.");
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const { authService } = await import("../../core/services/authService");
      const { sessionManager } = await import("../../core/services/sessionManager");
      const profile = await authService.loginWithEmail(email, password);
      
      if (profile.role === "Customer") {
        throw new Error("Unauthorized: Customers cannot access the administrative suite.");
      }
      
      sessionManager.saveSession(profile);
      // Navigation is handled by AppContext auth listener
    } catch (err: any) {
      setError(err.message || "Invalid credentials or unauthorized access.");
      setIsLoading(false);
    }
  };`
);

content = content.replace(
  /const handleQuickRoleSelect = \(role: typeof rolesList\[number\]\["role"\]\) => \{[\s\S]*?\}, 600\);\n  \};/,
  `const handleQuickRoleSelect = (role: typeof rolesList[number]["role"]) => {
    // Mock login is disabled in production
    setError("Quick mock login is disabled. Please use real administrative credentials.");
  };`
);

fs.writeFileSync('src/admin/login/AdminLoginView.tsx', content);
