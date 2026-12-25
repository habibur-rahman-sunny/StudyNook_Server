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

        // Collections
        const roomsCollection = db.collection('rooms');
        const bookingsCollection = db.collection('bookings');
        const usersCollection = db.collection('user');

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

        // Create Booking API
        app.post('/bookings', async (req, res) => {
            try {
                const { roomId, userId, bookingDate, startTime, endTime, specialNote } = req.body;

                // Validate required fields
                if (!roomId || !userId || !bookingDate || !startTime || !endTime) {
                    return res.status(400).send({
                        success: false,
                        message: "Please provide all required booking information"
                    });
                }

                if (!ObjectId.isValid(roomId)) {
                    return res.status(400).send({
                        success: false,
                        message: "Invalid room ID"
                    });
                }

                // Validate booking time
                const timeSlots = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"];

                if (!timeSlots.includes(startTime) || !timeSlots.includes(endTime) || startTime >= endTime) {
                    return res.status(400).send({
                        success: false,
                        message: "Invalid booking time"
                    });
                }

                // Validate booking date
                const today = new Intl.DateTimeFormat("en-CA", {
                    timeZone: "Asia/Dhaka",
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit"
                }).format(new Date());

                if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate) || bookingDate < today) {
                    return res.status(400).send({
                        success: false,
                        message: "Invalid booking date"
                    });
                }

                // Find room
                const room = await roomsCollection.findOne({
                    _id: new ObjectId(roomId)
                });

                if (!room) {
                    return res.status(404).send({
                        success: false,
                        message: "Room not found"
                    });
                }

                // Check booking conflicts
                const existingBooking = await bookingsCollection.findOne({
                    roomId: new ObjectId(roomId),
                    bookingDate,
                    status: "confirmed",
                    startTime: { $lt: endTime },
                    endTime: { $gt: startTime }
                });

                if (existingBooking) {
                    return res.status(409).send({
                        success: false,
                        message: "This room is already booked for the selected time"
                    });
                }

                // Calculate booking cost
                const totalHours = Number(endTime.split(":")[0]) - Number(startTime.split(":")[0]);
                const totalCost = totalHours * Number(room.hourlyRate || 0);

                // Booking document
                const bookingData = {
                    roomId: new ObjectId(roomId),
                    roomName: room.roomName,
                    userId,
                    bookingDate,
                    startTime,
                    endTime,
                    totalHours,
                    totalCost,
                    specialNote: specialNote || "",
                    status: "confirmed"
                };

                // Insert booking
                const result = await bookingsCollection.insertOne(bookingData);

                res.status(201).send({
                    success: true,
                    message: "Room booked successfully!",
                    insertedId: result.insertedId
                });

            } catch (error) {
                console.error("Create Booking Error:", error);
                res.status(500).send({
                    success: false,
                    message: "Failed to create booking"
                });
            }
        });

        // Get My Bookings API
        app.get('/my-bookings/:userId', async (req, res) => {
            try {
                const userId = req.params.userId;
                const result = await bookingsCollection.aggregate([
                    {
                        $match: { userId }
                    },
                    {
                        $lookup: {
                            from: "rooms",
                            localField: "roomId",
                            foreignField: "_id",
                            as: "room"
                        }
                    },
                    {
                        $unwind: {
                            path: "$room",
                            preserveNullAndEmptyArrays: true
                        }
                    },
                    {
                        $sort: { bookingDate: -1 }
                    }
                ]).toArray();

                res.send({
                    success: true,
                    data: result
                });

            } catch (error) {
                console.error("Get My Bookings Error:", error);
                res.status(500).send({
                    success: false,
                    message: "Failed to get bookings"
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