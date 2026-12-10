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
  res.render('auth/register', {
    title: 'Join OurSpace',
    errors: [],
    formData: {}
  });
};

const registerUser = async (req, res, next) => {
  try {
    const { username, email, password, displayName } = req.body;

    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      return res.status(400).render('forms/register', {
        title: 'Join OurSpace',
        errors: [{ msg: 'An account with that email already exists.' }],
        formData: req.body
      });
    }

    const existingUsername = await findUserByUsername(username);
    if (existingUsername) {
      return res.status(400).render('forms/register', {
        title: 'Join OurSpace',
        errors: [{ msg: 'That username is already taken.' }],
        formData: req.body
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await createUser({
      username,
      email,
      passwordHash,
      role: 'standard'
    });

    await createDefaultProfile(createdUser.user_id, displayName);

    req.session.user = {
      userId: createdUser.user_id,
      username: createdUser.username,
      role: createdUser.role
    };

    res.redirect(`/profiles/${createdUser.username}`);
  } catch (error) {
    next(error);
  }
};

registerRouter.get('/', requireGuest, showRegisterForm);
registerRouter.post(
  '/',
  requireGuest,
  validateRegistration,
  handleValidationErrors('auth/register'),
  registerUser
);

export default router;