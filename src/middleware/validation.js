import { body, validationResult } from 'express-validator';

export const validateRegistration = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters.')
    .isAlphanumeric()
    .withMessage('Username must contain only letters and numbers.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
  body('displayName')
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Display name is required (max 80 characters).')
    .escape()
];

export const validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
];

export const validateProfileUpdate = [
  body('displayName')
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Display name is required.')
    .escape(),
  body('headline')
    .trim()
    .isLength({ max: 160 })
    .withMessage('Headline cannot exceed 160 characters.')
    .escape(),
  body('bio')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Bio cannot exceed 2000 characters.')
    .escape(),
  body('mood')
    .trim()
    .isLength({ max: 50 })
    .withMessage('Mood cannot exceed 50 characters.')
    .escape(),
  body('photoUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Photo URL must be a valid http or https link.')
];

export const validateWallPost = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters.')
    .escape()
];

export const handleValidationErrors = (viewName) => {
  return (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render(viewName, {
        title: 'Validation Error',
        errors: errors.array(),
        formData: req.body
      });
    }
    next();
  };
};