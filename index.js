const express = require('express');
const { MongoClient } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(express.json());

// MongoDB Connection
const uri = process.env.AUTH_DB_URL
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

        // Get rooms collection
        const roomsCollection = db.collection('rooms');

        // Add Room API
        app.post('/rooms', async (req, res) => {
            try {
                const roomData = req.body;
                const result = await roomsCollection.insertOne(roomData);
                res.status(201).send({
                    success: true,
                    message: 'Room added successfully',
                    insertedId: result.insertedId
                });
            } catch (error) {
                console.error(error);
                res.status(500).send({
                    success: false,
                    message: 'Failed to add room'
                });
            }
        });

        app.listen(port, () => {
            console.log(`StudyNook Server running on port ${port}`);
        });

    } catch (error) {
        console.error('MongoDB Connection Error:', error);
    }
}

run();