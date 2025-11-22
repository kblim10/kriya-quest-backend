require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');

// Import models
const User = require('./models/User');
const connectDB = require('./config/database');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function createAdminAccount() {
  try {
    console.log('\n🔐 Kriya-Quest Admin Account Creator\n');
    console.log('═'.repeat(50));

    // Connect to database
    await connectDB();

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    
    if (existingAdmin) {
      console.log('\n⚠️  Admin account already exists!');
      console.log(`📧 Email: ${existingAdmin.email}`);
      console.log(`👤 Name: ${existingAdmin.name}\n`);
      
      const confirm = await question('Do you want to create another admin? (yes/no): ');
      if (confirm.toLowerCase() !== 'yes') {
        console.log('\n❌ Cancelled.\n');
        rl.close();
        process.exit(0);
      }
    }

    // Get admin details
    console.log('\n📝 Enter admin details:\n');
    
    const name = await question('Full Name: ');
    const email = await question('Email: ');
    const phoneNumber = await question('Phone Number: ');
    const password = await question('Password (min 6 characters): ');
    const confirmPassword = await question('Confirm Password: ');

    // Validation
    if (!name || !email || !phoneNumber || !password) {
      console.log('\n❌ All fields are required!\n');
      rl.close();
      process.exit(1);
    }

    if (password !== confirmPassword) {
      console.log('\n❌ Passwords do not match!\n');
      rl.close();
      process.exit(1);
    }

    if (password.length < 6) {
      console.log('\n❌ Password must be at least 6 characters!\n');
      rl.close();
      process.exit(1);
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log('\n❌ Email already registered!\n');
      rl.close();
      process.exit(1);
    }

    // Create admin user
    const adminUser = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phoneNumber,
      role: 'admin'
    });

    console.log('\n✅ Admin account created successfully!\n');
    console.log('═'.repeat(50));
    console.log('📧 Email:', adminUser.email);
    console.log('👤 Name:', adminUser.name);
    console.log('🔑 Role:', adminUser.role);
    console.log('═'.repeat(50));
    console.log('\n🚀 You can now login at:', process.env.FRONTEND_URL || 'http://localhost:5173/login');
    console.log('\n');

    rl.close();
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Error creating admin account:', error.message);
    rl.close();
    process.exit(1);
  }
}

// Handle Ctrl+C
rl.on('SIGINT', () => {
  console.log('\n\n❌ Cancelled by user.\n');
  rl.close();
  process.exit(0);
});

createAdminAccount();
