import express from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import { findUserByEmail } from '../models/user/user.js';
import { requireGuest } from '../middleware/auth.js';
import {
  validateLogin
} from '../middleware/validation.js';

const router = express.Router();

const showLoginForm = (req, res) => {
    console.log('Inside of showLoginForm..');
  res.render('forms/login', {
    title: 'Log In to OurSpace'
  });
};

const loginUser = async (req, res) => {
    const errors = validationResult(req);

    // Inside of validation results
    if (!errors.isEmpty()) {
        // Store each validation error as a separate flash message
        errors.array().forEach(error => {
            req.flash('error', error.msg);
        });
        return res.redirect('login');
    };

    const { email, password } = req.body;
    try {
        const foundUser = await findUserByEmail(email);

        if (!foundUser) {
            req.flash('warning', 'Invalid email or password.');
            return res.redirect('/login');
        }

        if (foundUser.is_banned) {
            req.flash('error', 'This account has been suspended by an administrator.');
            return res.redirect('/login');
        }

        const passwordMatches = await bcrypt.compare(password, foundUser.password_hash);
        
        if (!passwordMatches) {
            req.flash('warning', 'Invalid email or password.');
            return res.redirect('/login');
        }

        req.session.user = {
        userId: foundUser.user_id,
        username: foundUser.username,
        role: foundUser.role
        };

        req.flash('success', `Welcome back, ${foundUser.username}!`);
        res.redirect(`/profile/${foundUser.username}`);

    } catch (error) {
        console.log('Error logging in user: ', error);
        req.flash('error', 'Error logging in. Please try again.');
        res.redirect('/login'); 
    }
};

/**
 * Handle user logout.
 * 
 * NOTE: connect.sid is the default session cookie name since we did not
 * specify a custom name when creating the session in server.js.
 */
const logout = async (req, res) => {
  // #1 Check for session in the request
  if (!req.session) {
    req.flash('error', 'You aren\'t logged in.');
    return res.redirect('/')
  }
  // #2 Destroy the session in storage
  req.session.destroy( (destroyError) => {
      if(destroyError){
        console.error('Error destroying session:', destroyError);
        req.flash('error', 'Error logging out. Please try again.');
        /**
        * Clearing the session cookie from the browser anyway, so the client
        * does not keep sending an invalid session ID.
        */
        res.clearCookie('connect.sid');
        /** Might want toreturn res.status(500).send('Error logging out'); */
        /* Instead of redirecting. */
        return res.redirect('/');
      }
      res.clearCookie('connect.sid');
      res.redirect('/');
  })
}

router.get('/', requireGuest, showLoginForm);
router.post(
  '/',
  validateLogin,
  loginUser
);

export { logout };
export default router;