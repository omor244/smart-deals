
const express = require('express');
const cors = require('cors')
const app = express()
const jwt = require('jsonwebtoken');
const port = process.env.PORT || 3000



require('dotenv').config()
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.9gmdrlc.mongodb.net/?appName=Cluster0`;


const  admin = require("firebase-admin");

const serviceAccount = require("./smart-deals-eceaa-firebase-adminsdk-fbsvc-952cbbe61c.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});


app.use(cors())
app.use(express.json())


const varifyfirebasetoken =async (req, res, next) => {
   
    const authorization = req.headers.authorization 

    if (!authorization) {
        
        return res.status(401).send({message: 'unauthorized access'})
    }

    const token = authorization.split(' ')[1]

    try {
        const decode = await admin.auth().verifyIdToken(token)
        req.token_email = decode.email 
        
        next()
    }
    catch {
        return res.status(401).send({ message: 'unauthorized access' })       
    }

}





const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

app.get('/', (req, res) => {
    res.send('smart-deals server is runing')
})




async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();


        const db = client.db('smart-DB')
        const productscollections = db.collection('products')
        const bidscollections = db.collection('bids')
        const userscollections = db.collection("users")
       
        // jwt releated information 
        app.post('/getToken',   (req, res) => {
            const loggeruser = req.body
            const token = jwt.sign(loggeruser, process.env.jwt_sictet, { expiresIn: '1h' })
            
            res.send({ token: token })
        })

        app.get('/products', varifyfirebasetoken, async (req, res) => {

            // const projectfield = { title: 1, price_min: 1, image: 1}
            // const cursor = productscollections.find().sort({ price_min : 1}).skip(3).limit(3).project(projectfield)

            console.log(req.query)
            const email = req.query.email

            const query = {}
            if (email) {
                query.email = email
            }
            const cursor = productscollections.find(query)
            const result = await cursor.toArray()
            res.send(result)
        })

        app.get('/products/:id', async (req, res) => {

            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await productscollections.findOne(query)

            res.send(result)
        })

        app.get('/latest-products', async (req, res) => {

            const cursor = productscollections.find().sort({ created_at: -1 }).limit(6)

            const result = await cursor.toArray()

            res.send(result)
        })
        app.post('/users', async (req, res) => {
            const user = req.body

            const email = req.body.email
            const query = { email: email }
            const exsistinguser = await userscollections.findOne(query)

            if (exsistinguser) {
                res.send('this user already have do not add this ')
            }
            else {
                const result = await userscollections.insertOne(user)
                res.send(result)

            }
        })

        app.post('/products', async (req, res) => {
                  console.log('get header after using hooks',req.headers)
            const newproducts = req.body
            const result = await productscollections.insertOne(newproducts)
            res.send(result)
        })

        // bids related apis

        app.get('/bids', varifyfirebasetoken,  async (req, res) => {
          console.log(req)
          
            const email = req.query.email
                const query = {}
            if (email) {
                 
                if (email !== req.token_email) {
                 return res.status(403).send({message: 'forbided assess'})
             }
             
                // if (email !== req.token_email) {
                //     return res.status(403).send({message: 'fordiden access'})
                // }
                query.buyer_email = email
            }

            const cursor = bidscollections.find(query)
                const result = await cursor.toArray()
                res.send(result)
        })

        // app.get('/bids', logger, varifyfirebasetoken, async (req, res) => {
        //     console.log('to get token information', req)
        //     const email = req.query.email
        //     const query = {}
        //     if (email) {
        //         if (email !== req.token_email) {
                     
        //             return res.status(403).send({message: 'forbiden access'})
        //         }
        //         query.buyer_email = email
        //     }

        //     const cursor = bidscollections.find(query)
        //     const result = await cursor.toArray()

        //     res.send(result)
        // })

        app.get('/products/bids/:productId',  async (req, res) => {
            const id = req.params.productId

            const query = { product: id }

            const cursor = bidscollections.find(query).sort({ bid_price: -1 })
            const result = await cursor.toArray()

            res.send(result)
        })




        app.post('/bids', async (req, res) => {

            const newbids = req.body
            const result = await bidscollections.insertOne(newbids)

            res.send(result)
        })



        app.patch('/products/:id', async (req, res) => {

            const newproduct = req.body

            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const update = {
                $set: newproduct
            }
            const options = {}
            const result = await productscollections.updateOne(query, update, options)

            res.send(result)
        })

        app.delete('/products/:id', async (req, res) => {


            const id = req.params.id
            const query = { _id: new ObjectId(id) }

            const result = await productscollections.deleteOne(query)

            res.send(result)
        })

        app.delete('/bids/:id', async (req, res) => {

            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const result = await bidscollections.deleteOne(query)

            res.send(result)
        })





        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir)

app.listen(port, () => {
    console.log(`smart server is runing on port: ${port}`)
})

