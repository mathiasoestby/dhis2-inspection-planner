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

const getOrgIDs = (data) => {
    return data.events.events.map(event => event.orgId);
}

const mergeData = (data) => {
    return data.events.events.map(event => {
        let matchedValue = getOrgIDs(data).find(id => 
            event.orgId === id
        );

        return matchedValue;

        // return {
        //     name: matchedValue.displayName,
        //     orgId: matchedValue.id,
        //     occurredAt: event.occurredAt,
        //     inspectionElements: event.dataValues.map(value => ({
        //         dataName: data.dataElements.dataElements.find(dataElement => 
        //             dataElement.id === value.dataElement
        //         ).formName,
        //         dataValue: value.value,
        //     })),
        //     notes: event.notes,
        // }
    });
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

            {data.inspectionElements.map((inspection, key) => (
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

            {/* <DataTable>
                <DataTableHead>
                    <DataTableRow>
                        <DataTableColumnHeader></DataTableColumnHeader>
                        <DataTableColumnHeader>School</DataTableColumnHeader>
                        <DataTableColumnHeader>Date</DataTableColumnHeader>
                        <DataTableColumnHeader>Status</DataTableColumnHeader>
                    </DataTableRow>
                </DataTableHead>

                <DataTableBody>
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
                </DataTableBody>
            </DataTable> */}
        </>
    )
}
