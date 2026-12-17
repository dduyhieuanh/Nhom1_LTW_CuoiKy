import mongoose from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('Thiếu biến môi trường MONGODB_URI trong file .env');
  }
  const conn = await mongoose.connect(uri);
  console.log(`Đã kết nối MongoDB: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

export default connectDB;
