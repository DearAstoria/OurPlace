import express from 'express';
import { getAllActiveUsers } from '../models/user/user.js';
import registerRoutes from './register.js';
import loginRoutes from './login.js';
import profileRoutes from './profile.js';
import profile_postRoutes from './profile_post.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const members = await getAllActiveUsers();
    res.render('index', {
      title: 'OurSpace - A Place for our selves and our friends..',
      members
    });
  } catch (error) {
    next(error);
  }
});

router.use('/register', registerRoutes);
router.use('/login', loginRoutes);
router.use('/profiles', profileRoutes);
router.use('/posts', profile_postRoutes);

export default router;