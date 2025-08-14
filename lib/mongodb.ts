import { MongoClient, type Db } from "mongodb"

// Use environment variable for production
const uri = process.env.MONGODB_URI || "mongodb://localhost:27017"
const dbName = "LMS"

let client: MongoClient
let clientPromise: Promise<MongoClient>

if (process.env.NODE_ENV === "development") {
  const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>
  }

  if (!globalWithMongo._mongoClientPromise) {
    console.log("Creating new MongoDB connection...")
    client = new MongoClient(uri)
    globalWithMongo._mongoClientPromise = client.connect()
  }
  clientPromise = globalWithMongo._mongoClientPromise
} else {
  // In production, create a new client for each request
  client = new MongoClient(uri)
  clientPromise = client.connect()
}

export default clientPromise

export async function getDatabase(): Promise<Db> {
  try {
    console.log("Connecting to MongoDB...")
    const client = await clientPromise
    const db = client.db(dbName)
    console.log("Connected to database:", dbName)
    return db
  } catch (error) {
    console.error("MongoDB connection error:", error)
    throw error
  }
}
