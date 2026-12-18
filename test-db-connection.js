// Load environment variables from .env.local
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    envContent.split('\n').forEach(line => {
        const match = line.match(/^([^=:#]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            const value = match[2].trim().replace(/^["']|["']$/g, '');
            process.env[key] = value;
        }
    });
}

const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;

console.log('🔍 Checking database connection...\n');

if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI is not defined in .env.local');
    process.exit(1);
}

// Mask the password in the URI for display
const maskedUri = MONGODB_URI.replace(/:[^:@]+@/, ':****@');
console.log(`📍 Connection URI: ${maskedUri}\n`);

async function testConnection() {
    try {
        console.log('⏳ Attempting to connect...');

        await mongoose.connect(MONGODB_URI, {
            bufferCommands: false,
            serverSelectionTimeoutMS: 5000,
        });

        console.log('✅ Database connection successful!\n');

        // Get connection details
        const db = mongoose.connection.db;
        const admin = db.admin();

        console.log('📊 Database Information:');
        console.log(`   Database Name: ${db.databaseName}`);

        // List collections
        const collections = await db.listCollections().toArray();
        console.log(`   Collections: ${collections.length}`);

        if (collections.length > 0) {
            console.log('\n📦 Existing Collections:');
            collections.forEach((col, index) => {
                console.log(`   ${index + 1}. ${col.name}`);
            });
        } else {
            console.log('   No collections found (database is empty)');
        }

        // Test a simple query
        console.log('\n🔍 Testing query capability...');
        const testCollection = db.collection('users');
        const userCount = await testCollection.countDocuments();
        console.log(`   Users collection: ${userCount} documents`);

        console.log('\n✨ All checks passed! Database is ready to use.');

    } catch (error) {
        console.error('\n❌ Database connection failed!');
        console.error('\n📋 Error Details:');
        console.error(`   Name: ${error.name}`);
        console.error(`   Message: ${error.message}`);

        if (error.cause) {
            console.error(`   Cause: ${error.cause}`);
        }

        console.error('\n💡 Common Solutions:');
        console.error('   1. Check if MONGODB_URI is correctly set in .env.local');
        console.error('   2. Verify your MongoDB credentials (username/password)');
        console.error('   3. Ensure your IP address is whitelisted in MongoDB Atlas');
        console.error('   4. Check if the database cluster is running');
        console.error('   5. Verify network connectivity to MongoDB');

        process.exit(1);
    } finally {
        await mongoose.connection.close();
        console.log('\n🔌 Connection closed.');
    }
}

testConnection();
