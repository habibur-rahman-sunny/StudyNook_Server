const express = require('express');
const { MongoClient } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(express.json());

// MongoDB Connection
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@authpractice-cluster0.ws8k8d8.mongodb.net/`;

const client = new MongoClient(uri);

async function run() {
    try {
        await client.connect();

        const db = client.db('study-nook');

        console.log('MongoDB Connected Successfully!');

        // Test API
        app.get('/', (req, res) => {
            res.send('StudyNook Server is Running!');
        });

        app.listen(port, () => {
            console.log(`StudyNook Server running on port ${port}`);
        });

    } catch (error) {
        console.error('MongoDB Connection Error:', error);
    }
}

run();