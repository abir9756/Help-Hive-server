import express from 'express';
import 'dotenv/config'
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';
import { createRemoteJWKSet, jwtVerify } from 'jose';


const app = express()
const PORT = 5000


app.use(cors())
app.use(express.json());


const client = new MongoClient(process.env.MONGODB_URI);


export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}


const mongoClient = await connectToMongoDB();
const db = mongoClient.db('helphive');
const createEventCollection = db.collection('createEvent')
const bookingCollection = db.collection('Eventbookings')


const varifyToken = async(req,res,next)=>{
    const authHeader = req.headers.authorization
    
  if(!authHeader){
    return res.status(401).send({msg:'Unauthorized'})
  }
  const token = authHeader.split(" ")[1]
    console.log(token)
    if(!token){
    return res.status(401).send({msg:'Unauthorized'})
    }

    const JWKS = createRemoteJWKSet(new URL('http://localhost:3000/api/auth/jwks'))

    try {
       const {payload} = await jwtVerify(token,JWKS)
       console.log(payload)
      next()
    } catch (error) {
    return res.status(500).send({msg:'Server error'})
    }
};



app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.post('/createEvent/:id',varifyToken,async(req,res)=>{
    const data = req.body
    const result = await createEventCollection.insertOne(data)
    res.send(result)
    console.log(data)
})

app.get('/upcomingEvent',async(req,res)=>{
   try {
    const today = new Date().toISOString().split("T")[0];

    const events = await createEventCollection
      .find({
        date: { $gte: today }
      })
      .sort({ date: 1 })
      .toArray();
     
    res.send(events);
  } catch (error) {
    res.status(500).send({ message: "Failed to fetch events" });
  }
});
//     const result = await createEventCollection.find().toArray()
//     res.send(result)
// })

app.get('/upcomingEvent/:id',varifyToken,async(req,res)=>{
  const id = req.params.id;
  const result = await createEventCollection.findOne({ _id: new ObjectId(id) });
  res.send(result) 
})


app.post('/eventBookings',varifyToken,async(req,res)=>{
  const data = req.body;
  const result = await bookingCollection.insertOne(data);
  res.json(result)
  console.log(result)
})

app.get('/userBookings/:email',varifyToken,async(req,res)=>{
  const {email}=req.params
  const result = await bookingCollection.find({email:email}).toArray()
  res.send(result)
})

app.delete('/userBookings/:id',varifyToken,async(req,res)=>{
  const {id} = req.params
  const result = await bookingCollection.deleteOne({ _id:id})
  res.send(result)
})

// app.patch('/userBookings/:id',async(req,res)=>{
//   const {id} = req.params

//   if (!ObjectId.isValid(id)) {
//     return res.status(400).json({ message: 'Invalid booking id.' })
//   }

//   const {_id, ...updatedData} = req.body;

//   const result = await bookingCollection.updateOne(
//     {_id: new ObjectId(id)},
//     {$set:updatedData}
//   )

//   res.json(result)
// })

app.patch('/createEvent/:id',varifyToken,async(req,res)=>{
  const id = req.params.id
  const updatedData = req.body;
  const result = await createEventCollection.updateOne(
    {_id: new ObjectId(id)},
    {$set:updatedData} 
  )

  res.json(result)
})

app.delete('/createEvent/:id',varifyToken,async(req,res)=>{
  const {id} = req.params
  const result = await createEventCollection.deleteOne({_id: new ObjectId(id)})
  res.send(result)
   console.log(result)
})

app.get('/manageEvent/:email',varifyToken,async(req,res)=>{
  const {email}=req.params
  const result = await createEventCollection.find({organizerEmail:email}).toArray()
  res.send(result)
  console.log(result  )
})

app.listen(PORT, () => {
  console.log(`server running successfully on port ${PORT}`)
})