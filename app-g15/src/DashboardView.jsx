import { useDataQuery } from '@dhis2/app-runtime'
import { useState } from 'react'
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
    Button,
    Modal,
    ModalTitle,
    ModalContent,
    ModalActions,
    ButtonStrip,
    Pagination,
    DropdownButton,
    FlyoutMenu,
    MenuItem,
    MenuSectionHeader,
    Label,
    Card,
} from '@dhis2/ui'

// All school inspections:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe

// School inspection values for a given org unit:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe&orgUnit=dsNcRCZo2aV

// Data field values:
// https://research.im.dhis2.org/in5320g15/api/dataElements/DATAELEMENTID

const PAGE_SIZES = ['5', '10', '15', '20', '25', '30', '35', '40', '45', '50'];

const eventQuery = {
    events: {
        resource: 'tracker/events',
        params: {
            program: 'UxK2o06ScIe', // program id for school inspections
            fields: 'status,orgUnit,occurredAt,createdBy[username],updatedBy[username],dataValues[dataElement,value],notes',
        }
    }
}

const metaDataQuery = {
    organisationUnits: {
        resource: 'organisationUnits',
        params: ({ orgUnitIDs }) => ({
            filter: `id:in:[${orgUnitIDs.join(',')}]`,
            fields: 'id,displayName,parent[children[id,displayName,programs]]'
        })
    },
    dataElements: {
        resource: 'dataElements',
        params: ({ dataElementIDs }) =>  ({
            filter: `id:in:[${dataElementIDs.join(',')}]`,
            fields: 'id,formName',
        })
    },
}

const getPerformanceIndicators = (inspectionElements) => {
    let seatCount = 0;
    let learnerCount = 0;
    let textbookCount = 0;
    let classroomCount = 0;
    let teacherCount = 0;
    let toiletCount = 0;

    inspectionElements.forEach(element => { 
        if (element.dataName === 'Lower Secondary Certified Teachers' ||
            element.dataName === 'Primary Certified Teachers' ||
            element.dataName === 'Tertiary Certified Teachers' ||
            element.dataName === 'Upper Secondary Certified Teachers'
        ) {
            teacherCount += parseInt(element.dataValue);
        }

        if (element.dataName === 'Toilet for boys' ||
            element.dataName === 'Toilet for girls'
        ) {
            toiletCount += parseInt(element.dataValue);
        }

        if (element.dataName === 'Amount of Maths Textbooks' ||
            element.dataName === 'Amount of Science Textbooks' ||
            element.dataName === 'CHK English Textbooks' ||
            element.dataName === 'Amount of Integrated Science Textbooks' ||
            element.dataName === 'Amount of SES Textbooks'
        ) {
            textbookCount += parseInt(element.dataValue);
        }

        if (element.dataName === 'Total number of classrooms') {
            classroomCount += parseInt(element.dataValue);
        }

        if (element.dataName === 'Actual amount of searts') {
            seatCount += parseInt(element.dataValue);
        }

        if (element.dataName === 'Learners') {
            learnerCount += parseInt(element.dataValue);
        }

    });

    return [
        {
            dataName: 'Learners',
            dataValue: learnerCount,
        },
        {
            dataName: 'Seats',
            dataValue: seatCount,
        },
        {
            dataName: 'Textbooks across all levels and subjects',
            dataValue: textbookCount,
        },
        {
            dataName: 'Classrooms',
            dataValue: classroomCount,
        },
        {
            dataName: 'Teachers across all levels',
            dataValue: teacherCount,
        },
        {
            dataName: 'Toilets',
            dataValue: toiletCount,
        }
    ];
};

// Help-function for finding inspection of compared school:
const inspectionsForGivenOrg = (eventsData, orgUnitId) => {
    return eventsData.events.events.filter(event =>
        event.orgUnit === orgUnitId
    );
};

// Help-function for transforming inspection event to values we want to retrieve:
const transformInspection = (events, metaData) => {
    return events.map(event => ({
        occurredAt: event.occurredAt,
        createdBy: event.createdBy,
        updatedBy: event.updatedBy,
        status: event.status,
        notes: event.notes.map(note => note.value),
        elements: event.dataValues.map(value => {
            const element = metaData.dataElements.dataElements.find(element =>
                element.id === value.dataElement
            );
            return {
                dataName: element.formName,
                dataValue: value.value
            };
        })
    })) 
};

const mergeData = (eventsData, metaData) => {
    // A set of organisation unit IDs that appears in the school inspections done:
    const orgs = new Set(eventsData.events.events.map(event => event.orgUnit));

    // Filter out org-objects which doesnt appear to have a school inspection:
    const orgsWithEvent = metaData.organisationUnits.organisationUnits.filter(org => orgs.has(org.id));

    return orgsWithEvent.map(org => {
        let matchedEvents = eventsData.events.events.filter(event => 
            event.orgUnit === org.id
        );

        let inspections = transformInspection(matchedEvents, metaData);

        return {
            name: org.displayName,
            orgId: org.id,
            comparisonSchools: org.parent.children
                .map(child => ({
                    name: child.displayName,
                    orgId: child.id,
                    inspections: transformInspection(inspectionsForGivenOrg(eventsData, child.id), metaData),
                    programs: child.programs,
                }))
                .filter(school => 
                    school.orgId !== org.id && 
                    school.programs.some(program => program.id === 'UxK2o06ScIe') &&
                    // Filter out schools that doesnt have an inspection done:
                    school.inspections.length > 0
                ),
            inspections: inspections,
        };
    });
};

const Loading = () => (
    <Box>
        <CenteredContent>
            <CircularLoader />
        </CenteredContent>
    </Box>
);

const compare = (first, second, handleCloseComp) => {
    const comparisonData = first.inspections[0].elements.map(firstElement => {
        const secondElement = second.inspections[0].elements.find(element =>
            element.dataName === firstElement.dataName
        );

        // Some inspections doesnt have values assigned for some data elements:
        const firstValue = parseInt(firstElement.dataValue) || 0;
        const secondValue = secondElement ? (parseInt(secondElement.dataValue) || 0) : 0;

        return {
            dataName: firstElement.dataName, // dataname is same for both
            firstValue: firstValue,
            secondValue: secondValue,
            difference: firstValue - secondValue,
            percentDifference: firstValue !== 0 ? ((secondValue - firstValue) / firstValue * 100).toFixed(1) : 'N/A'
        }
    });

    return (
        <Modal onClose={handleCloseComp}>
            <ModalTitle>Comparison</ModalTitle>

            <ModalContent>
                <Box>
                    <h3>{first.name} - {second.name}</h3>
                    {comparisonData.map((data, index) => (
                        <Box key={index} style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '8px',
                        }}>
                            <p style={{
                                flex: 1,
                                textAlign: 'center',
                                margin: '0 16px',
                            }}>{data.dataName}</p>

                            {data.firstValue > data.secondValue && 
                            <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                <Tag positive>{data.firstValue}</Tag>
                                <Tag negative>{data.secondValue}</Tag>
                            </Box>
                            }    

                            {data.firstValue < data.secondValue && 
                            <>
                                <Tag negative>{data.firstValue}</Tag>
                                <Tag positive>{data.secondValue}</Tag>
                            </>
                            }    
                            {data.firstValue === data.secondValue && 
                            <>
                                <Tag neutral>{data.firstValue}</Tag>
                                <Tag neutral>{data.secondValue}</Tag>
                            </>
                            }
                        </Box>
                    ))}
                </Box>
            </ModalContent>
            <ModalActions>
                <ButtonStrip>
                    <Button onClick={handleCloseComp}>Close</Button>
                </ButtonStrip>
            </ModalActions>
        </Modal>
    )
};

function DashboardContent({ eventsData }) {
    const [selectedSchool, setSelectedSchool] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [currentPageSize, setCurrentPageSize] = useState(10); 

    const [expandedRow, setExpandedRow] = useState(null);
    const [selectedInspection, setSelectedInspection] = useState(null);
    const [selectedName, setSelectedName] = useState("");

    const handleOpen = (inspection, name) => {
        setSelectedInspection(inspection);
        setSelectedName(name);
    };

    const handleClose = () => {
        setSelectedInspection(null);
        setSelectedName("");
    };

    const [selectedComp, setSelectedComp] = useState(null);
    const handleOpenComp = (school, compSchool) => {
        setSelectedSchool(school);
        setSelectedComp(compSchool);
    };
    const handleCloseComp = () => {
        setSelectedSchool(null);
        setSelectedComp(null);
    };

    const orgUnitIDs = [... new Set(eventsData.events.events.map(event => event.orgUnit))];
    const dataElementIDs = [... new Set(eventsData.events.events.flatMap(event => 
        event.dataValues.map(dataValue => dataValue.dataElement)
    ))];

    const { loading, error, data } = useDataQuery(metaDataQuery, { variables: { orgUnitIDs, dataElementIDs } });

    if (loading) return Loading();
    if (error) return <p>Error: {error.message}</p>

    let mergedData = mergeData(eventsData, data);
    console.log("MERGED DATA: ", mergedData);

    const totalSchools = mergedData.length;
    const pageCount = Math.ceil(totalSchools / currentPageSize);
    const startIndex = (currentPage - 1) * currentPageSize;
    const endIndex = startIndex + currentPageSize;
    const schoolsOnCurrentPage = mergedData.slice(startIndex, endIndex);

    const handlePageChange = (nextPage) => {
        setCurrentPage(nextPage);
    };

    const handlePageSizeChange = (newPageSize) => {
        setCurrentPageSize(parseInt(newPageSize));
        setCurrentPage(1);
    };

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
                        <DataTableColumnHeader>Action</DataTableColumnHeader>
                        <DataTableColumnHeader>Status</DataTableColumnHeader>
                    </DataTableRow>
                </DataTableHead>

                <DataTableBody>
                    {schoolsOnCurrentPage.map((data, key) => (
                        <DataTableRow
                            key={key}
                            expanded={expandedRow === key}
                            onExpandToggle={() => setExpandedRow(expandedRow === key ? null : key)}
                            expandableContent={
                                <DataTable>
                                    <DataTableHead>
                                        <DataTableRow key={key}>
                                            <DataTableColumnHeader>Done by</DataTableColumnHeader>
                                            <DataTableColumnHeader>Inspection date</DataTableColumnHeader>
                                            <DataTableColumnHeader>Status</DataTableColumnHeader>
                                            <DataTableColumnHeader>Action</DataTableColumnHeader>
                                        </DataTableRow>
                                    </DataTableHead>

                                    <DataTableBody>
                                        {data.inspections.map((inspection, key) => 
                                            <DataTableRow key={key}>
                                                <DataTableCell staticStyle>{inspection.createdBy.username}</DataTableCell>
                                                <DataTableCell staticStyle>{inspection.occurredAt.split('T')[0]}</DataTableCell>
                                                <DataTableCell staticStyle>{inspection.status}</DataTableCell>
                                                <DataTableCell staticStyle>
                                                    <Button small onClick={() => handleOpen(inspection, data.name)}>View</Button>
                                                </DataTableCell>
                                            </DataTableRow>
                                        )}
                                    </DataTableBody>
                                </DataTable>
                            }
                        >
                            <DataTableCell staticStyle>{data.name}</DataTableCell>
                            <DataTableCell staticStyle>{data.inspections[0].occurredAt.split('T')[0]}</DataTableCell>
                            <DataTableCell staticStyle>{data.inspections.length}</DataTableCell>
                            <DataTableCell staticStyle>
                                <DropdownButton component={
                                    <FlyoutMenu maxHeight='300px'>
                                        <MenuSectionHeader dense={true} label='Schools from same district' />

                                        {data.comparisonSchools.length > 0 ? (
                                        data.comparisonSchools.map((school, index) =>
                                            <MenuItem key={index} label={school.name} onClick={() => handleOpenComp(data, school)} /> 
                                        )) : (
                                            <MenuItem label='No schools available to compare with' />
                                        )}
                                    </FlyoutMenu>
                                }>Compare with</DropdownButton>
                            </DataTableCell>
                            <DataTableCell staticStyle>
                                <Tag neutral>Neutral</Tag>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            {selectedSchool && selectedComp && compare(selectedSchool, selectedComp, handleCloseComp)}
            
            {selectedInspection && (
                <Modal onClose={handleClose}>
                    <ModalTitle>Inspection - {selectedName}</ModalTitle>

                    <ModalContent>
                        {selectedInspection.elements.map((element, key) => 
                            <Box key={key}>
                                <p>{element.dataName}</p>
                                <InputField staticStyle value={element.dataValue} readOnly />
                            </Box>
                        )}

                        <h3>Notes</h3>

                        {selectedInspection.notes && selectedInspection.notes.length > 0 ? (
                            selectedInspection.notes.map((note, key) => 
                                <Box key={key}>
                                    <InputField staticStyle value={note} readOnly />
                                </Box>
                            )) : (<p>No notes available.</p>)
                        }
                    </ModalContent>

                    <ModalActions>
                        <ButtonStrip end>
                            <Button onClick={handleClose}>Close</Button>
                        </ButtonStrip>
                    </ModalActions>
                </Modal>
            )}

            <Pagination
                page={currentPage}
                pageCount={pageCount}
                pageSize={currentPageSize} 
                total={totalSchools}
                pageSizes={PAGE_SIZES}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
            />
        </>
    )
}

export default function DashboardView() {
    const { loading, error, data } = useDataQuery(eventQuery);

    if (loading) return Loading();
    if (error) return <p>Error: {error.message}</p>;

    return <DashboardContent eventsData={data} />;
}
