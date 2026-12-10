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
  res.render('forms/login', {
    title: 'Log In to OurSpace',
    errors: [],
    formData: {}
  });
};

const loginUser = async (req, res, next) => {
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
        return res.status(401).render('forms/login', {
            title: 'Log In to OurSpace',
            errors: [{ msg: 'Invalid email or password.' }],
            formData: req.body
        });
        }

        if (foundUser.is_banned) {
        return res.status(403).render('forms/login', {
            title: 'Account Suspended',
            errors: [{ msg: 'This account has been suspended by an administrator.' }],
            formData: req.body
        });
        }

        const passwordMatches = await bcrypt.compare(password, foundUser.password_hash);
        
        if (!passwordMatches) {
        return res.status(401).render('forms/login', {
            title: 'Log In to OurSpace',
            errors: [{ msg: 'Invalid email or password.' }],
            formData: req.body
        });
        }

        req.session.user = {
        userId: foundUser.user_id,
        username: foundUser.username,
        role: foundUser.role
        };

        res.redirect(`/profiles/${foundUser.username}`);
    } catch (error) {
        next(error);
    }
};

const logoutUser = (req, res, next) => {
  req.session.destroy((destroyError) => {
    if (destroyError) {
      return next(destroyError);
    }
    res.clearCookie('connect.sid');
    res.redirect('/');
  });
};

loginRouter.get('/login', requireGuest, showLoginForm);
loginRouter.post(
  '/login',
  requireGuest,
  validateLogin,
  loginUser
);
loginRouter.post('/logout', requireAuth, logoutUser);

export default router;