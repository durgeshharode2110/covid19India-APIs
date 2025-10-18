const express = require('express');
const app = express();
const {open} = require('sqlite');
const sqlite3 = require('sqlite3');
const path = require("path");
const dbPath = path.join(__dirname,'covid19India.db');

app.use(express.json())



let db=null;
let initializeDBandServer=async()=>{
    try{
    db = await open({
        filename:dbPath,
        driver:sqlite3.Database
    })
    app.listen(5003,()=>{
    console.log(`Server running at http://localhost:5003/`)
    })
}
catch(e){
    console.log(`DB ERROR :${e}`);
    process.exit(1);

}
     
}

initializeDBandServer();

const getStateJSONRow=(eachRow)=>{
    return ({
             stateId :eachRow.state_id,
             stateName : eachRow.state_name,
             population:eachRow.population                   

    })
}

function getDistrict(districtDetails){
    
   let district={
             districtId : districtDetails.district_id,
             districtName:districtDetails.district_name,
             stateId:districtDetails.state_id,
             cases:districtDetails.cases,
             cured:districtDetails.cured,
             active:districtDetails.active,
             deaths:districtDetails.deaths
         
       }
    return district   

  
}

function getStatesJSON(statics){
    return {
             totalCases:statics.total_cases,
             totalCured:statics.total_cured,
             totalActive:statics.total_active,
             totalDeaths:statics.total_deaths
        
    }
}






// GET STATES API1
app.get('/states/',async(request,response)=>{
    let getStatesQuery = `SELECT *
                            FROM state;`;
    let stateArray= await db.all(getStatesQuery) ;
    response.send(stateArray.map(eachRow => getStateJSONRow(eachRow)))                       
})


// GET STATE API2
app.get('/states/:stateId/',async(request,response)=>{
    let {stateId} = request.params;
    let getStateQuery = `SELECT *
                            FROM state 
                            WHERE state_id like '${stateId}';`
    let stateDetails = await db.get(getStateQuery)  ;
                          
      stateDetails = getStateJSONRow(stateDetails);
      response.send(stateDetails);  


})
// POST District in District table API 3
app.post("/districts/",async(request,response)=>{
    let {districtName,stateId,cases,cured,active,deaths} = request.body;
    let addDistrictSqlQuery = `INSERT INTO district (district_name,state_id,cases,cured,active,deaths)
                                VALUES 
                                     ('${districtName}',
                                        '${stateId}',
                                        '${cases}',
                                        '${cured}',
                                       '${active}',
                                       '${deaths}');`;
    await db.run(addDistrictSqlQuery)   ;
    response.send(`District Successfully Added`)                                 
                                        
})

// GET DISTRICT API4
app.get('/districts/:districtId/',async(request,response)=>{
    let {districtId} = request.params
    const getDistrictsQuery = `SELECT *
                                    FROM district
                                    
                                    Where district_id like '${districtId}';`;
    let districtDetails = await db.get(getDistrictsQuery) ;
   let district= getDistrict(districtDetails) ;
      
    response.send(district);                            
})
// DELETE DISTRICT with districtId API 5

app.delete('/districts/:districtId',async(request,response)=>{
    let {districtId} = request.params;
    let deleteDistrictQuery = `DELETE FROM district WHERE district_id like ${districtId}`;
    await db.run(deleteDistrictQuery);
    response.send('District Removed');


})  ;


// MODIFY DISTRICT DETAILS  API 6

app.put('/districts/:districtId/', async(request,response)=>{
   let {districtId} = request.params;
    let {districtName,stateId,cases,cured,active,deaths} = request.body;
    let modifyDistrictSqlQuery =  `UPDATE district 
                                      SET 
                                          district_name = '${districtName}',
                                          state_id = '${stateId}',
                                          cases = '${cases}',
                                          cured = '${cured}',
                                          active = '${active}',
                                          deaths= '${deaths}'
                                        WHERE district_id like '${districtId}'  ;`;

    await db.run(modifyDistrictSqlQuery)  ;
    response.send(`District Details Updated`)                                  
})

// state statics API 7 

app.get(`/states/:stateId/stats/`,async(request,response)=>{
    let {stateId } = request.params;
    let getStateDetailsQuery = `SELECT sum(cases) as total_cases,sum(cured) as total_cured , sum(active) as total_active , sum(deaths) as total_deaths 
                            FROM district 
                            WHERE state_id like '${stateId}';`;
    let statics=await db.get(getStateDetailsQuery) ;
    let stats= getStatesJSON(statics);
    response.send(stats);
                                

})

// GET STATE OF DISTRICT  API 8
app.get("/districts/:districtId/details/",async(request,response)=>{
    let {districtId} = request.params ;
    let getStateQuery = `SELECT state_name from district inner join  state where district_id like '${districtId}';`;
    let stateNameObj=await db.get(getStateQuery)
    response.send({stateName:stateNameObj.state_name})
})

module.exports = app;
