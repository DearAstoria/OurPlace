import express from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import { findUserByEmail } from '../models/user/user.js';
import { requireAuth, requireGuest } from '../middleware/auth.js';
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
        res.redirect(`/profiles/${foundUser.username}`);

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
const logoutUser = (req, res) => {
    // First, check if there is a session object on the request
    if (!req.session) {
        // If no session exists, there's nothing to destroy,
        // so we just redirect the user back to the home page
        return res.redirect('/');
    }
    // Call destroy() to remove this session from the store (PostgreSQL in our case)
    req.session.destroy((destroyError) => {
        if (destroyError) {
            // If something goes wrong while removing the session from the database:
            console.error('Error destroying session:', destroyError);
            /**
             * Clear the session cookie from the browser anyway, so the client
             * does not keep sending an invalid session ID.
             */
            res.clearCookie('connect.sid');
            /** 
             * Normally we would respond with a 500 error since logout did not fully succeed.
             * Example: return res.status(500).send('Error logging out');
             * 
             * Since this is a practice site, we will redirect to the home page anyway.
             */
            return res.redirect('/');
        }
        // If session destruction succeeded, clear the session cookie from the browser
        res.clearCookie('connect.sid');
        // Redirect the user to the home page
        res.redirect('/');
    });
};

router.get('/', requireGuest, showLoginForm);
router.post(
  '/',
  validateLogin,
  loginUser
);
router.post('/logout', requireAuth, logoutUser);

export default router;