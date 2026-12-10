import express from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import {
  createUser,
  findUserByEmail,
  findUserByUsername
} from '../models/user/user.js';
import { createDefaultProfile } from '../models/profile/profile.js';
import { requireGuest } from '../middleware/auth.js';
import {
  validateRegistration,
} from '../middleware/validation.js';
const router = express.Router();

const showRegisterForm = (req, res) => {
  res.render('forms/register', {
    title: 'Join OurSpace',
  });
};

const registerUser = async (req, res) => {
    const errors = validationResult(req);

    // Inside of validation results
    if (!errors.isEmpty()) {
        // Store each validation error as a separate flash message
        errors.array().forEach(error => {
            req.flash('error', error.msg);
        });
        return res.redirect('/register');
    };

    const { username, email, password, displayName } = req.body;
    try {
        // Check if email already exists in database
        if(await findUserByEmail(email)){
            req.flash('warning', "An account with that email already exists.");
            return res.redirect('/register');
        };
        
        if (await findUserByUsername(username)) {
            req.flash('warning', "That username is already taken.");
            return res.redirect('/register');
        }

        const passwordHash = await bcrypt.hash(password, 10);
        
        try {
            const createdUser = await createUser({
            username,
            email,
            passwordHash,
            role: 'standard'
            });

            await createDefaultProfile(createdUser.user_id, displayName);
            
            console.log('Successfuly saved user to database');
            req.flash('success', 'Successfuly Registered, you may now login.');
            res.redirect('/login');
        } catch (error) {
            console.log("Error saving user to database: ", error);
            req.flash('error', 'Error Registering');
            res.redirect('/register');
        }
    } catch (error) {
        console.log("Error: ", error);
        res.redirect('/register');
    }
};

router.get('/', requireGuest, showRegisterForm);
router.post(
  '/',
  validateRegistration,
  registerUser
);

export default router;