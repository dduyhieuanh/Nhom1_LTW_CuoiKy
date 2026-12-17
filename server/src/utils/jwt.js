import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Thiếu biến môi trường JWT_SECRET trong file .env');
  }
  return secret;
};

// Chỉ lưu sub (id người dùng) và role trong payload — không lưu thông tin nhạy cảm
export const signToken = (user) => {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
  };
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const verifyToken = (token) => jwt.verify(token, getJwtSecret());
