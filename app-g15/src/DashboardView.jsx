import { useDataQuery } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'
import {
    DataTable,
    DataTableHead,
    DataTableRow,
    DataTableColumnHeader,
    DataTableBody,
    DataTableCell,
    Tag,
    Box,
    CenteredContent,
    CircularLoader,
    InputField,
    Input
} from '@dhis2/ui'

// All school inspections:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe

// School inspection values for a given org unit:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe&orgUnit=dsNcRCZo2aV

// Data field values:
// https://research.im.dhis2.org/in5320g15/api/dataElements/DATAELEMENTID

const queries = {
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
            fields: 'id,displayName'
        }
    },
    dataElements: {
        resource: 'dataElements',
        params: {
            paging: false,
            fields: 'id,formName',
        }
    },
}

const mergeData = (data) => {
    // A set of organisation unit IDs that appears in the school inspections done:
    const orgs = new Set(data.events.events.map(event => event.orgUnit));

    // Filter out org-objects which doesnt appear to have a school inspection:
    const orgsWithEvent = data.organisationUnits.organisationUnits.filter(org => orgs.has(org.id));

    return orgsWithEvent.map(org => {
        let matchedEvents = data.events.events.filter(event => 
            event.orgUnit === org.id
        );

        return {
            name: org.displayName,
            orgId: org.id,
            inspections: matchedEvents.map(event => ({
                occurredAt: event.occurredAt,
                createdBy: event.createdBy,
                updatedBy: event.updatedBy,
                needFollowUp: event.followUp,
                elements: event.dataValues.map(value => { 
                    // Find the name for the dataElement:
                    const element = data.dataElements.dataElements.find(element =>
                        element.id === value.dataElement
                    );
                    return {
                        dataName: element.formName,
                        dataValue: value.value
                    }
                })
            }) 
        )}
    })
}

const Loading = () => {
    <Box>
        <CenteredContent>
            <CircularLoader />
        </CenteredContent>
    </Box>
}

const getExpandableContent = (data) => {
    return (
        <>
            <h2>Inspection</h2>

            {data.inspections.map((inspection, key) => (
                <>
                    <p key={key}>{inspection.dataName}</p>
                    <InputField value={inspection.dataValue} readOnly />
                </>
            ))}

            <h3>Notes</h3>

            {data.notes.map((note, key) => (
                <InputField key={key} value={note.value} readOnly />
            ))}
        </>
    )
}


export default function DashboardView() {
    const { loading, error, data } = useDataQuery(queries);
    const [expandedRow, setExpendedRow] = useState(null);

    if (loading) return Loading(); 
    if (error) return <p>Error: {error.message}</p>;

    let mergedData = mergeData(data);
    console.log("MERGED DATA: ", mergedData);

    return (
        <>
            <h1>Dashboard</h1> 

             <DataTable>
                <DataTableHead>
                    <DataTableRow>
                        <DataTableColumnHeader></DataTableColumnHeader>
                        <DataTableColumnHeader>School</DataTableColumnHeader>
                        <DataTableColumnHeader>Latest</DataTableColumnHeader>
                        <DataTableColumnHeader>Number of inspections</DataTableColumnHeader>
                        <DataTableColumnHeader>Status</DataTableColumnHeader>
                    </DataTableRow>
                </DataTableHead>

                <DataTableBody>
                    {mergedData.map((data, key) => (
                        <DataTableRow
                            key={key}
                            expanded={expandedRow === key}
                            onExpandToggle={() => setExpendedRow(expandedRow === key ? null : key)}
                            expandableContent={
                                <DataTable>
                                    <DataTableHead>
                                        <DataTableRow>
                                            <DataTableColumnHeader>Done by</DataTableColumnHeader>
                                            <DataTableColumnHeader>Is a follow up</DataTableColumnHeader>
                                            <DataTableColumnHeader>Occurance</DataTableColumnHeader>
                                        </DataTableRow>
                                    </DataTableHead>

                                    <DataTableBody>
                                        {data.inspections.map((inspection, key) => 
                                            <DataTableRow>{}</DataTableRow> 
                                        )}
                                    </DataTableBody>
                                </DataTable>
                            }
                        ></DataTableRow>
                    ))}
                </DataTableBody>

                {/* <DataTableBody>
                    {mergedData.map((data, key) => (
                        <DataTableRow 
                            key={key}
                            expanded={expandedRow === key}
                            onExpandToggle={() => setExpendedRow(expandedRow === key ? null : key)}
                            expandableContent={getExpandableContent(data)}
                            >
                            <DataTableCell >{data.name}</DataTableCell>
                            <DataTableCell>{data.occurredAt.split('T')[0]}</DataTableCell>
                            <DataTableCell>
                                <Tag neutral>Status</Tag>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody> */}
            </DataTable>
        </>
    )
}
