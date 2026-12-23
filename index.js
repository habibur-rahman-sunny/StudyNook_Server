const express = require('express');
const cors = require("cors");
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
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

        // add-room API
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

        // Get posted data to sending client side
        app.get("/rooms", async (req, res) => {
            try {
                const result = await roomsCollection.find().toArray();
                res.send({
                    success: true,
                    data: result
                });
            } catch (error) {
                console.error("Get Rooms Error:", error);
                res.status(500).send({
                    success: false,
                    message: "Failed to get rooms"
                });
            }
        });

        // Get a specific item
        app.get('/rooms/:id', async (req, res) => {
            const id = req.params.id;
            if (!ObjectId.isValid(id)) {
                return res.status(400).json({ message: "Invalid ID" });
            }
            const result = await roomsCollection.findOne({
                _id: new ObjectId(id)
            });
            if (!result) {
                return res.status(404).json({
                    message: "Room not found"
                });
            }

            res.json(result);
        });

        // Update room data using PUT API
        app.put("/rooms/:id", async (req, res) => {
            const id = req.params.id;
            const updatedRoom = req.body;
            const result = await roomsCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updatedRoom }
            );
            res.send({
                success: result.modifiedCount > 0,
                result
            });
        });

        // Delete room data from database
        app.delete("/rooms/:id", async (req, res) => {
            const id = req.params.id;
            const result = await roomsCollection.deleteOne({
                _id: new ObjectId(id)
            });
            res.send({
                success: result.deletedCount > 0,
                result
            });
        });

        app.listen(port, () => {
            console.log(`StudyNook Server running on port ${port}`);
        });

    } catch (error) {
        console.error('MongoDB Connection Error:', error);
    }
}

run();