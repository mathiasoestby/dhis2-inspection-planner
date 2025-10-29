import { useDataQuery } from '@dhis2/app-runtime'

// All school inspections:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe

// School inspection values for a given org unit:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe&orgUnit=dsNcRCZo2aV

// Data field values:
// https://research.im.dhis2.org/in5320g15/api/dataElements/DATAELEMENTID

const query = {
    events: {
        resource: 'tracker/events',
        params: {
            program: 'UxK2o06ScIe', // program id for school inspections
        }
    },
    organisationUnits: {
        resource: 'organisationUnits',
        params: {
            paging: false,
        }
    }
}

const mergeData = (data) => {
    return data.events.events.map(event => {
        let matchedValue = data.organisationUnits.organisationUnits.find(organisation => 
            organisation.id === event.orgUnit
        );

        return {
            name: matchedValue.displayName,
            orgId: matchedValue.id,
            occurredAt: event.occurredAt,
            inspectionElements: event.dataValues.map(value => ({
                dataElementId: value.dataElementId,
                dataValue: value.value,
            })),
            notes: event.notes,
        }
    })
}


export default function DashboardView() {
    const { loading, error, data} = useDataQuery(query);
    
    if (loading) return <p>Loading ...</p>
    if (error) return <p>Error: {error.message}</p>

    if (data) {
        let mergedData = mergeData(data);
        console.log("DATA: ", mergedData);
    }

    return (
        <>
            <h1>Dashboard</h1>

            <ul>
                {data.events.events.map((event, eventKey) => (
                    <p>{event.orgUnit}</p>
                ))}
            </ul>
        </>
    )
}
