const fs=require('fs')
const http=require('http')
const zlib = require("zlib");
const { pipeline } = require("stream");
const url = require("url");
//https://planetary-eclipse-416631.postman.co/workspace/My-Workspace~25c98fe9-e57b-4960-8110-a08cc2fd99be/collection/26332606-44c78732-c662-45da-a0ef-c12d3624610a?action=share&source=copy-link&creator=26332606
//Part 1
//1
// const ReadableStream=fs.createReadStream("./big.txt",{encoding:"utf-8"});
// ReadableStream.on("data",(chunck)=>{
//     console.log("log each chunk");
//     console.log(chunck);
// })

// ReadableStream.on("end",()=>{
//     console.log('end');
    
// })

// ReadableStream.on("error",(err)=>{
//     console.log("error",err.message);
    
// })

//2
// const WritableStream=fs.createWriteStream("./dest.txt",{encoding:"utf-8"});
// const ReadableStreamEx2=fs.createReadStream("./source.txt",{encoding:'utf8'});

// ReadableStreamEx2.on("data",(chunk)=>{
//     console.log("Chunks of Ex 2",chunk);
//     WritableStream.write(chunk);
    
// })
// ReadableStreamEx2.on("end",()=>{
//     console.log("Read Stram 2 End");
    
// })

// ReadableStreamEx2.on("error",(err)=>{
//     console.log("error read ex2:",err.message);
    
// })

// WritableStream.on("error",(err)=>{
//     console.log("error write ex2:",err.message);
    
// })


//3
// const source = fs.createReadStream("./data.txt");
// const gzip = zlib.createGzip();
// const destination = fs.createWriteStream("./data.txt.gz");
// pipeline(source,gzip,destination,(err)=>{
//     if(err){
//         console.log(err.message);
        
//     }else{
//         console.log(`File Compressed`);
        
//     }
// })

//Part 2
async function readUsers() {
    try {
        const data = await fs.promises.readFile("./user.json", "utf-8");
        return JSON.parse(data || "[]");
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}

async function writeUsers(data) {
    await fs.promises.writeFile("./user.json", JSON.stringify(data), "utf-8");
}

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const path = parsedUrl.pathname;
    const method = req.method;
    
    const id = path.split("/")[2]; 
    
    res.setHeader("Content-Type", "application/json");

    if (method === "GET" && path === "/user") {
        const users = await readUsers();
        return res.end(JSON.stringify(users));
    }
    
    if (method === "GET" && path.startsWith("/user/") && id) {
        const users = await readUsers();
        const user = users.find((user) => String(user.id) === id); 
        
        if (!user) {
            res.statusCode = 404;
            return res.end(JSON.stringify({ message: `User ${id} not found` }));
        }
        
        return res.end(JSON.stringify(user));
    }

    if (method === "POST" &&  path === "/user") {
        
        let body="";
        req.on("data",(chunk)=>{
            body += chunk;
        })

        req.on("end",async ()=>{
            const newUser=JSON.parse(body);
            const users = await readUsers();
            const id=Date.now().toPrecision();
            console.log(id);
            
            newUser.id=id;
            users.push(newUser);
            await writeUsers(users);
            res.statusCode="201"
            return res.end(JSON.stringify({message:"User Added",data:{newUser}
            }))
        })
    }

    if (method === "PATCH" && path.startsWith("/user/") && id) {


        let body="";
        req.on("data",(chunk)=>{
            body += chunk;
        })

        req.on("end",async ()=>{
            const NewData=JSON.parse(body);
            let updatedFields = [];
            if(NewData.age){
                updatedFields.push("age");
            }
            if(NewData.name){
                updatedFields.push("name");
            }
            if(NewData.email){
                updatedFields.push("email");
            }

            if(updatedFields.lenght>1){
                updatedFields.join(" and ")
            }else if(updatedFields.lenght==0){
                return res.end(JSON.stringify({message:"No Data to Update user"}))
            }
            const users = await readUsers();
            const userIndex = users.findIndex((user) => String(user.id) === id); 
            if (userIndex === -1) {
                res.statusCode = 404;
                return res.end(JSON.stringify({ message: `User ${id} not found` }));
            }
            users[userIndex]={...users[userIndex],...NewData};
            await writeUsers(users);
            res.statusCode="201"
            return res.end(JSON.stringify({message:`User ${updatedFields} Updated`}))
        })
    }

    if (method === "DELETE" && path.startsWith("/user/") && id) {
        const users = await readUsers();
        const FilteredUsers=users.filter((user)=>String(user.id)!==id)
        if(FilteredUsers.length==users.lenght){
            res.statusCode="404";
            return res.end(JSON.stringify({ message: `User ${id} not found` }))
        }
        await writeUsers(FilteredUsers);
        res.end(JSON.stringify({message:"User deleted successfully"}))
    }
    
});

server.listen(3000, () => {
    console.log("server is running on port 3000");
});

//Part 3
//1
//its a process that allows it to handle asynchronous, non-blocking operations on a single thread.
//2
//Libuv is a C-based library that provides Node.js with its event loop, thread pool, and asynchronous I/O capabilities, enabling non-blocking operations.
//3
//Node.js Passes async tasks (time blocking, file I/O, network requests, streams, os operations) to libuv/OS system threads, continues executing other code, and once tasks finish, their callbacks are pushed to the event queue for the event loop to execute and after the call stack finished from synchronous codes start add from event queue .
//4
//Call Stack: Executes synchronous JavaScript code.
//Event Queue: Stores callbacks from async operations waiting to run.
//Event Loop: Moves callbacks from the queue to the call stack when it is empty.
//5
//The thread pool is a group of background virtual threads used by libuv to handle heavy async tasks (file system, crypto). Its size is set as default 4 using:
//UV_THREADPOOL_SIZE
//6
//Blocking code: Runs synchronously and stops the event loop until finished.
//Non-blocking code: Passed to libuv/OS, allowing Node.js to continue executing other tasks while waiting for completion.