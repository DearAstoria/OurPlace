import { body} from 'express-validator';

const validateRegistration = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters.')
    .isAlphanumeric()
    .withMessage('Username must contain only letters and numbers.'),
  body('email')
    .trim()
    .isEmail()
    .isLength({ max: 255})
    .withMessage('Email address is too long')
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
  body('displayName')
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('Display name is required (max 80 characters).')
    .escape() // Turns special characters into HTML entities
];            // to prevent Cross-Site Scripting (XSS) attacks.

const validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required.')
];

const validateProfileUpdate = [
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
    .matches(/^(https?:\/\/[\w.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?|[\w.-]+(\/[\w.-]+)*\.(jpe?g|png|gif|webp|avif|svg))$/i)
    .withMessage('Photo URL must be a valid http/https link or an image path (.jpg, .png, .gif, .webp, .avif, .svg).')  
  ];

const validateWallPost = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters.')
    .escape()
];

const validateWorkflowSubmission = [
  body('requestType')
    .isIn(['artist_verification', 'support_ticket'])
    .withMessage('Please choose a valid request type.'),
  body('subject')
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Subject must be between 3 and 150 characters.')
    .escape(),
  body('details')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Details must be between 10 and 2000 characters.')
    .escape()
];

const validateWorkflowStageUpdate = [
  body('newStatus')
    .isIn(['submitted', 'under_review', 'resolved', 'rejected'])
    .withMessage('Invalid workflow status.'),
  body('staffNote')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Please include a staff response note.')
    .escape()
];

const validateThemeCreation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Theme name must be between 2 and 80 characters.')
    .escape(),
  body('cssClass')
    .trim()
    .matches(/^[a-z0-9-]+$/)
    .withMessage('CSS class must contain only lowercase letters, numbers, and hyphens.'),
  body('description')
    .trim()
    .isLength({ max: 500 })
    .escape()
];

const validateTrackCreation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage('Track title is required.')
    .escape(),
  body('artist')
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage('Artist name is required.')
    .escape(),
  body('genre')
    .trim()
    .isLength({ max: 60 })
    .escape(),
  body('audioUrl')
    .trim()
    .notEmpty()
    .withMessage('Audio URL or path is required.')
];

export { validateRegistration, validateLogin,
         validateProfileUpdate, validateWallPost,
         validateWorkflowSubmission, validateWorkflowStageUpdate,
         validateThemeCreation, validateTrackCreation };