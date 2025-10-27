import { useDataQuery } from "@dhis2/app-runtime"


const inspectionsQuery = {
    events: {
        resource: 'tracker/events',
        params: {
            program: 'UxK2o06ScIe',
        }
    }
}

export function Dashboard() {

    const { loading, error, data } = useDataQuery(inspectionsQuery);

    if (loading) return <p>Loading ...</p>
    if (error) return <p>Error: {error.message}</p>

    if (data) {
        console.log(data);
    }

    return (
        <>
            <h1>Dashboard</h1>

            <ul>
                {data.events.events.map(event => (
                    <li key = {event.event}>
                        Event ID: {event.event}, Created: {event.created}
                    </li>
                ))}
            </ul>
        </>
    )
}