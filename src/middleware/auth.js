const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  next();
};


/**
 * Middleware to require authentication for protected routes.
 * Redirects to login page if user is not authenticated.
 * Sets res.locals.isLoggedIn = true for authenticated requests.
 */
const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) {
        // User is authenticated - set UI state and continue
        res.locals.isLoggedIn = true;
        next();
    } else {
        // User is not authenticated - redirect to login
        res.redirect('/login');
    }
};
 // So people that are logged in can't access the login or register pages.
const requireGuest = (req, res, next) => {
  if (req.session && req.session.user) {
      console.log("User is logged in, redirecting to profile page.");
    return res.redirect(`/profiles/${req.session.user.username}`);
  }
  console.log("User is not logged in, allowing access to login page.");
  next();
};


/**
 * Middleware factory to require specific role for route access
 * Returns middleware that checks if user has the required role
 * 
 * @param {Set<string>} roleName - The role name required (e.g., 'admin', 'user')
 * @returns {Function} Express middleware function
 */
const requireRole = (roleName) => {
    return (req, res, next) => {
        // Check if user is logged in first
        if (!req.session || !req.session.user) {
            req.flash('error', 'You must be logged in to access this page.');
            return res.redirect('/login');
        }

        // Check if user's role matches the required role
        if (!(roleName.has(req.session.user.role))) {
            req.flash('error', 'You do not have permission to access this page.');
            return res.redirect('/');
        }
        // User has required role, continue
        next();
    };
};

export { requireLogin, requireGuest, requireRole, requireAuth };