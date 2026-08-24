require('dotenv').config();

module.exports = {
  cognodb: {
    uri: process.env.COGNODB_URI || 'bolt://localhost:7687',
    user: process.env.COGNODB_USER || 'cognodb',
    password: process.env.COGNODB_PASSWORD || '',
  },
  server: {
    port: parseInt(process.env.PORT, 10) || 3000,
    env: process.env.NODE_ENV || 'development'
  }
};
