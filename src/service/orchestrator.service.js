//PORT
//ACQ-URL = http://localhost:3001/sample
//PRED-URL = http://localhost:3002/predicitions
async function predictionFetch(featrures, dataId){
    if(!response.ok) {
        throw new Error
        {
            `Prediction returned HTTP ${response.status}`
        }
        ;

        const data = await response.json();
        console.log(data);
        return data;
    }
}

async function workflow(){
    const{dataId, features} = await acquireSamplefetch();
    console.log(dataId);
    console.log(features);

    const {predictionId, prediction} = await
}