import { useDataQuery } from '@dhis2/app-runtime'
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
    CircularLoader
} from '@dhis2/ui'
import { useEffect, useState } from 'react'

// All school inspections:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe

// School inspection values for a given org unit:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe&orgUnit=dsNcRCZo2aV

// Data field values:
// https://research.im.dhis2.org/in5320g15/api/dataElements/DATAELEMENTID

const inspectionQuery = {
    events: {
        resource: 'tracker/events',
        params: {
            program: 'UxK2o06ScIe', // program id for school inspections
        }
    }
}

const orgQuery = {
    organisationUnits: {
        resource: 'organisationUnits',
        params: {
            paging: false,
            fields: 'id,displayName'
        }
    }
}

const deQuery = {
    dataElements: {
        resource: 'dataElements',
        params: {
            paging: false,
            fields: 'id,formName',
        }
    }
}

const mergeData = (inspection, org, data) => {
    return inspection.events.events.map(event => {
        let matchedValue = org.organisationUnits.organisationUnits.find(organisation => 
            organisation.id === event.orgUnit
        );

        return {
            name: matchedValue.displayName,
            orgId: matchedValue.id,
            occurredAt: event.occurredAt,
            inspectionElements: event.dataValues.map(value => ({
                dataName: data.dataElements.dataElements.find(dataElement => 
                    dataElement.id === value.dataElement
                ).formName,
                dataValue: value.value,
            })),
            notes: event.notes,
        }
    });
}

const Loading = () => {
    <Box>
        <CenteredContent>
            <CircularLoader />
        </CenteredContent>
    </Box>
}


export default function DashboardView() {
    const { loading: inspectionLoading, error: inspectionError, data: inspectionData } = useDataQuery(inspectionQuery);
    const { loading: orgLoading, error: orgError, data: orgData } = useDataQuery(orgQuery);
    const { loading: deLoading, error: deError, data: deData } = useDataQuery(deQuery);
    const [expandedRow, setExpendedRow] = useState(null);
    
    if (inspectionLoading) return Loading(); 
    if (inspectionError) return <p>Error: {inspectionError.message}</p>;

    if (orgLoading) return Loading(); 
    if (orgError) return <p>Error: {orgError.message}</p>;

    if (deLoading) return Loading(); 
    if (deError) return <p>Error: {deError.message}</p>;

    console.log("DATAELEMENTS: ", deData);
    console.log("EVENTS: ", inspectionData);

    let mergedData = mergeData(inspectionData, orgData, deData);
    console.log("DATA: ", mergedData);

    return (
        <>
            <h1>Dashboard</h1> 

            <DataTable>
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
                            expandableContent={
                                data.inspectionElements.map((inspection, key) => (
                                        <p key={key}>{inspection.dataName}: {inspection.dataValue}</p>
                                ))
                            }
                            >
                            <DataTableCell >{data.name}</DataTableCell>
                            <DataTableCell>{data.occurredAt.split('T')[0]}</DataTableCell>
                            <DataTableCell>
                                <Tag neutral>Status</Tag>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>
        </>
    )
}
