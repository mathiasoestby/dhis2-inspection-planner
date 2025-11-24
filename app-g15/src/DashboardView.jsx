import { useDataQuery } from '@dhis2/app-runtime'
import { useState } from 'react'
import styles from './DashboardView.module.css'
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
    Tab,
    TabBar,
    spacers,
    Card,
} from '@dhis2/ui'

const PAGE_SIZES = ['5', '10', '15', '20', '25', '30', '35', '40', '45', '50'];

const eventQuery = {
    events: {
        resource: 'tracker/events',
        params: {
            program: 'UxK2o06ScIe', // program id for school inspections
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

const convertToLikertAnswer = (element) => {
    switch (element.dataValue) {
        case "1": return "Strongly disagree";
        case "2": return "Disagree";
        case "3": return "Undecided";
        case "4": return "Agree";
        case "5": return "Strongly agree";
        default: return "N/A";
    };
};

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

        if (element.dataName === 'Actual amount of seats') {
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
        let matchedEvents = eventsData.events.events
            .filter(event => event.orgUnit === org.id)
            .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));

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
                    // Filter out schools that doesnt have an inspection done:
                    school.programs.some(program => program.id === 'UxK2o06ScIe') &&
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

const getRatios = (indicators) => {
    return [
        {
            dataName: 'Seat-to-learner ratio',
            min: 1.0,
            dataValue: (indicators.find(i => i.dataName === 'Seats').dataValue / indicators.find(i => i.dataName === 'Learners').dataValue).toFixed(1),
        },
        {
            dataName: 'Textbook-to-learner ratio',
            min: 1.0,
            dataValue: (indicators.find(i => i.dataName === 'Textbooks across all levels and subjects').dataValue / indicators.find(i => i.dataName === 'Learners').dataValue).toFixed(1),
        },
        {
            dataName: 'Learner-to-classroom ratio',
            min: 53.0,
            dataValue: (indicators.find(i => i.dataName === 'Learners').dataValue / indicators.find(i => i.dataName === 'Classrooms').dataValue).toFixed(1),
        },
        {
            dataName: 'Learner-to-teacher ratio',
            min: 45.0,
            dataValue: (indicators.find(i => i.dataName === 'Learners').dataValue / indicators.find(i => i.dataName === 'Teachers across all levels').dataValue).toFixed(1),
        },
        {
            dataName: 'Learner-to-toilet ratio',
            min: 25.0,
            dataValue: (indicators.find(i => i.dataName === 'Learners').dataValue / indicators.find(i => i.dataName === 'Toilets').dataValue).toFixed(1),
        },
    ]
};

// Helper function to parse the different values a datavalue can have:
const parseValue = (value) => {
    if (value == null) return null;
    if (value === 'true') return true;
    if (value === 'false') return false;

    const number = parseInt(value);
    return Number.isNaN(number) ? null : number;
};

// Function to get comparion data and show in a modal with datatable:
const compare = (first, second, handleCloseComp, selected, setSelected) => {
    const comparisonData = first.inspections[0].elements.map(firstElement => {
        const secondElement = second.inspections[0].elements.find(element =>
            element.dataName === firstElement.dataName
        );

        if (firstElement.dataName === "The computer lab is in good condition" || 
            firstElement.dataName === "The electricity supply is in good condition" ||
            firstElement.dataName === "The handwashing facilities are in good condition" ||
            firstElement.dataName === "The school library is in good condition" ||
            firstElement.dataName === "The yard/playground is kept clean, tidy and safe" 
        ) {
            return {
                dataName: firstElement.dataName,
                firstValue: convertToLikertAnswer(firstElement),
                secondValue: secondElement ? convertToLikertAnswer(secondElement) : 'N/A',
                difference: 'N/A'
            };
        }

        // Some inspections doesnt have values assigned for some data elements:
        // !Hacky solution for renaming the value (could have edited 
        // the name of dataelement in the dhis-instance instead):
        const dataname = firstElement.dataName === "Lower Secondary Certified Teachers" ? "Number of teachers" : firstElement.dataName;
        const firstValue = parseValue(firstElement.dataValue);
        const secondValue = parseValue(secondElement?.dataValue);
        const difference = (typeof firstValue === 'number' && typeof secondValue === 'number') ? firstValue - secondValue : 'N/A';

        return {
            dataName: dataname, // dataname is same for both
            firstValue: typeof firstValue === 'boolean' ? String(firstValue) : firstValue,
            secondValue: typeof secondValue === 'boolean' ? String(secondValue) : secondValue,
            difference: difference,
        };
    });

    const performanceComparisonData = getPerformanceIndicators(first.inspections[0].elements).map(firstInspection => {
        const secondInspection = getPerformanceIndicators(second.inspections[0].elements).find(element =>
            element.dataName === firstInspection.dataName
        );

        const firstValue = parseValue(firstInspection.dataValue);
        const secondValue = parseValue(secondInspection.dataValue);
        const difference = (typeof firstValue === 'number' && typeof secondValue === 'number') ? firstValue - secondValue : 'N/A';

        return {
            dataName: firstInspection.dataName, // name for both is same
            firstValue: firstValue,
            secondValue: secondValue,
            difference: difference, 
        };
    });

    const firstIndicators = getPerformanceIndicators(first.inspections[0].elements);
    const secondIndicators = getPerformanceIndicators(second.inspections[0].elements);
    const comparisonRatios = getRatios(firstIndicators).map(firstRatio => {
        const secondRatios = getRatios(secondIndicators).find(ratio =>
            ratio.dataName === firstRatio.dataName
        );

        return {
            dataName: firstRatio.dataName, // same for both
            firstValue: firstRatio.dataValue,
            secondValue: secondRatios.dataValue,
            min: firstRatio.min // same for both
        };
    });

    return (
        <Modal onClose={handleCloseComp}>
            <ModalTitle>Comparing</ModalTitle>

            <ModalContent>
                <TabBar>
                    <Tab selected={selected === 'inspection'} onClick={() => setSelected('inspection')}>Inspection</Tab>
                    <Tab selected={selected === 'performance'} onClick={() => setSelected('performance')}>Performance</Tab>
                    <Tab selected={selected === 'ratios'} onClick={() => setSelected('ratios')}>Indicator Ratio</Tab>
                </TabBar>

                {selected === 'inspection' && (
                    <DataTable>
                        <DataTableHead>
                            <DataTableRow>
                                <DataTableColumnHeader>Inspection element</DataTableColumnHeader>
                                <DataTableColumnHeader>{first.name}</DataTableColumnHeader>
                                <DataTableColumnHeader>{second.name}</DataTableColumnHeader>
                                <DataTableColumnHeader>Difference</DataTableColumnHeader>
                            </DataTableRow>
                        </DataTableHead>

                        <DataTableBody>
                            {comparisonData.map((data, index) => 
                                <DataTableRow key={index}>
                                    <DataTableCell staticStyle>{data.dataName}</DataTableCell>
                                    <DataTableCell staticStyle>{data.firstValue}</DataTableCell>
                                    <DataTableCell staticStyle>{data.secondValue}</DataTableCell>
                                    <DataTableCell staticStyle>
                                        {typeof data.difference === 'number' ? (
                                            data.difference > 0 ? (
                                                <Tag positive>{data.difference}</Tag>
                                            ) : (
                                                <Tag negative>{data.difference}</Tag>
                                            )
                                        ) : (
                                            <Tag neutral>{data.difference}</Tag>
                                        )}
                                    </DataTableCell>
                                </DataTableRow> 
                            )}
                        </DataTableBody>
                    </DataTable>
                )}

                {selected === 'performance' && (
                        <DataTable>
                            <DataTableHead>
                                <DataTableRow>
                                    <DataTableColumnHeader>Performance Indicator</DataTableColumnHeader>
                                    <DataTableColumnHeader>{first.name}</DataTableColumnHeader>
                                    <DataTableColumnHeader>{second.name}</DataTableColumnHeader>
                                    <DataTableColumnHeader>Difference</DataTableColumnHeader>
                                </DataTableRow>
                            </DataTableHead>

                            <DataTableBody>
                                {performanceComparisonData.map((data, index) => 
                                    <DataTableRow key={index}>
                                        <DataTableCell staticStyle>{data.dataName}</DataTableCell>
                                        <DataTableCell staticStyle>{data.firstValue}</DataTableCell>
                                        <DataTableCell staticStyle>{data.secondValue}</DataTableCell>
                                        <DataTableCell staticStyle>
                                            {typeof data.difference === 'number' ? (
                                                data.difference > 0 ? (
                                                    <Tag positive>{data.difference}</Tag>
                                                ) : (
                                                    <Tag negative>{data.difference}</Tag>
                                                )
                                            ) : (
                                                <Tag neutral>{data.difference}</Tag>
                                            )}
                                        </DataTableCell>
                                    </DataTableRow>
                                )}
                            </DataTableBody>
                        </DataTable>
                )}

                {selected === 'ratios' && (
                        <DataTable>
                            <DataTableHead>
                                <DataTableRow>
                                    <DataTableColumnHeader>Ratio</DataTableColumnHeader>
                                    <DataTableColumnHeader>Minimum ratio</DataTableColumnHeader>
                                    <DataTableColumnHeader>{first.name}</DataTableColumnHeader>
                                    <DataTableColumnHeader>{second.name}</DataTableColumnHeader>
                                </DataTableRow>
                            </DataTableHead>

                            <DataTableBody>
                                {comparisonRatios.map((data, index) => 
                                    <DataTableRow key={index}>
                                        <DataTableCell staticStyle>{data.dataName}</DataTableCell>
                                        <DataTableCell staticStyle>1:{data.min}</DataTableCell>
                                        <DataTableCell staticStyle>
                                            {data.firstValue >= data.min ? (
                                                <Tag positive>{data.firstValue}</Tag>
                                            ) : (
                                                <Tag negative>{data.firstValue}</Tag>
                                            )}
                                        </DataTableCell>
                                        <DataTableCell staticStyle>
                                            {data.secondValue >= data.min ? (
                                                <Tag positive>{data.secondValue}</Tag>
                                            ) : (
                                                <Tag negative>{data.secondValue}</Tag>
                                            )}
                                        </DataTableCell>
                                    </DataTableRow>
                                )}
                            </DataTableBody>
                        </DataTable>
                )}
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
    const [selectedComp, setSelectedComp] = useState(null);
    const [teachers, setTeachers] = useState(0);
    const [seats, setSeats] = useState(0);
    const [learners, setLearners] = useState(0);
    const [textbooks, setTextbooks] = useState(0);
    const [toilets, setToilets] = useState(0);
    const [classrooms, setClassroom] = useState(0);
    const [selected, setSelected] = useState('inspection');

    const handleOpen = (inspection, name) => {
        setSelectedInspection(inspection);
        setSelectedName(name);
        handleRatios(inspection.elements);
    };

    const handleClose = () => {
        setSelectedInspection(null);
        setSelectedName("");
        setTeachers(0);
        setSeats(0);
        setLearners(0);
        setTextbooks(0);
        setToilets(0);
        setClassroom(0);
    };

    const handleOpenComp = (school, compSchool) => {
        setSelectedSchool(school);
        setSelectedComp(compSchool);
    };
    const handleCloseComp = () => {
        setSelectedSchool(null);
        setSelectedComp(null);
    };

    const handleRatios = (indicatorArray) => {
        for (let i = 0; i < indicatorArray.length; i++) {
        // total numbers of toilets
        if (indicatorArray[i].dataName === "Toilet for boys") {
            setToilets((toilets) => toilets + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "Toilet for girls") {
            setToilets((toilets) => toilets + Number(indicatorArray[i].dataValue));
        }
        // total numbers of teachers
        else if (indicatorArray[i].dataName === "Primary Certified Teachers") {
            setTeachers((teachers) => teachers + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "Upper Secondary Certified Teachers") {
            setTeachers((teachers) => teachers + Number(indicatorArray[i].dataValue)
            );
        } else if (indicatorArray[i].dataName === "Tertiary Certified Teachers") {
            setTeachers((teachers) => teachers + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "Lower Secondary Certified Teachers") {
            setTeachers((teachers) => teachers + Number(indicatorArray[i].dataValue));
        }
        // total numbers of seats
        else if (indicatorArray[i].dataName === "Actual amount of seats") {
            setSeats((seats) => seats + Number(indicatorArray[i].dataValue));
        }
        // total numbers of learners
        else if (indicatorArray[i].dataName === "Learners") {
            setLearners((learners) => learners + Number(indicatorArray[i].dataValue));
        }
        // total numbers of textbooks
        else if (indicatorArray[i].dataName === "Amount of Maths Textbooks") {
            setTextbooks((textbooks) => textbooks + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "Amount of Science Textbooks") {
            setTextbooks((textbooks) => textbooks + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "CHK English Textbooks") {
            setTextbooks((textbooks) => textbooks + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "Amount of Integrated Science Textbooks") {
            setTextbooks((textbooks) => textbooks + Number(indicatorArray[i].dataValue));
        } else if (indicatorArray[i].dataName === "Amount of SES Textbooks") {
            setTextbooks((textbooks) => textbooks + Number(indicatorArray[i].dataValue));
        // total number of classroom (including both the clean and secure and the non clean and secure classrooms)
        } else if (indicatorArray[i].dataName === "Total number of classrooms") {
            setClassroom((classrooms) => classrooms + Number(indicatorArray[i].dataValue));
        };
    }};

    const orgUnitIDs = [... new Set(eventsData.events.events.map(event => event.orgUnit))];
    const dataElementIDs = [... new Set(eventsData.events.events.flatMap(event => 
        event.dataValues.map(dataValue => dataValue.dataElement)
    ))];

    const { loading, error, data } = useDataQuery(metaDataQuery, { variables: { orgUnitIDs, dataElementIDs } });

    if (loading) return Loading();
    if (error) return <p>Error: {error.message}</p>

    let mergedData = mergeData(eventsData, data);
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

    const ratios = {
        teachers: teachers.toString(),
        seats: seats.toString(),
        learners: learners.toString(),
        textbooks: textbooks.toString(),
        toilets: toilets.toString(),
        classrooms: classrooms.toString(),

        seat_to_learner: (seats / learners).toString(),
        textbook_to_learner: (textbooks / learners).toString(),
        learner_to_classroom: (learners / classrooms).toString(),
        learner_to_teacher: (seats / learners).toString(),
        learner_to_toilet: (seats / learners).toString(),
    };

    return (
        <>
            <h1 style={{ marginLeft: spacers.dp16 }}>Dashboard</h1> 

            <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
                <DataTable>
                    <DataTableHead>
                        <DataTableRow>
                            <DataTableColumnHeader></DataTableColumnHeader>
                            <DataTableColumnHeader>School</DataTableColumnHeader>
                            <DataTableColumnHeader>Latest</DataTableColumnHeader>
                            <DataTableColumnHeader>Number of inspections</DataTableColumnHeader>
                            <DataTableColumnHeader>Action</DataTableColumnHeader>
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
                                            {data.inspections.map((inspection, index) => 
                                                <DataTableRow key={index}>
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
                            </DataTableRow>
                        ))}
                    </DataTableBody>
                </DataTable>

                {selectedSchool && selectedComp && compare(selectedSchool, selectedComp, handleCloseComp, selected, setSelected)}
                
                {selectedInspection && (
                    <Modal onClose={handleClose}>
                        <ModalTitle>Inspection - {selectedName}</ModalTitle>

                        <ModalContent>
                            {selectedInspection.elements.map((element, key) => 
                                element.dataName === "The computer lab is in good condition" || 
                                element.dataName === "The electricity supply is in good condition" ||
                                element.dataName === "The handwashing facilities are in good condition" ||
                                element.dataName === "The school library is in good condition" ||
                                element.dataName === "The yard/playground is kept clean, tidy and safe"
                                ? (
                                    <Box key={key}>
                                        <p>{element.dataName}</p>
                                        <InputField staticStyle value={convertToLikertAnswer(element)} readOnly />
                                    </Box>
                                ) : (
                                    <Box key={key}>
                                        {/* hacky solution for renaming the value */}
                                        <p>{element.dataName==="Lower Secondary Certified Teachers" ? "Number of teachers" : element.dataName}</p>
                                        <InputField staticStyle value={element.dataValue} readOnly />
                                    </Box>
                                )
                            )}

                            <h3>Notes</h3>

                            {selectedInspection.notes && selectedInspection.notes.length > 0 ? (
                                selectedInspection.notes.map((note, key) => 
                                    <Box key={key}>
                                        <InputField staticStyle value={note} readOnly />
                                    </Box>
                                )) : (<p>No notes available.</p>)
                            }

                            <h3>Summary</h3>
                            <Box>
                                <p>Total numbers of toilets</p>
                                <InputField staticStyle value={ratios.toilets} readOnly />
                            </Box>
                            <Box>
                                <p>Total numbers of teachers</p>
                                <InputField staticStyle value={ratios.teachers} readOnly />
                            </Box>
                            <Box>
                                <p>Total numbers of textbooks</p>
                                <InputField staticStyle value={ratios.textbooks} readOnly />
                            </Box>
                            <Box>
                                <p>Total numbers of learners</p>
                                <InputField staticStyle value={ratios.learners} readOnly />
                            </Box>
                            <Box>
                                <p>Total numbers of seats</p>
                                <InputField staticStyle value={ratios.seats} readOnly />
                            </Box>
                            <Box>
                                <p>Total number of classrooms</p>
                                <InputField staticStyle value={ratios.classrooms} readOnly />
                            </Box>
                            <h3>Ratios</h3>
                            <Box>
                                <p>Seat-to-learner ratio (minimum value = 1)</p>
                                <InputField staticStyle value={ratios.seat_to_learner} readOnly />
                            </Box>
                            <Box>
                                <p>Textbook-to-learner ratio (minimum value = 1)</p>
                                <InputField staticStyle value={ratios.textbook_to_learner} readOnly
                            />
                            </Box>
                            <Box>
                                <p>Learner-to-classroom ratio (minimum value = 53)</p>
                                <InputField staticStyle value={ratios.learner_to_classroom} readOnly
                            />
                            </Box>
                            <Box>
                                <p>Learner-to-teacher ratio (minimum value = 45)</p>
                                <InputField staticStyle value={ratios.learner_to_teacher} readOnly
                            />
                            </Box>
                            <Box>
                                <p>Learner-to-toilet ratio (minimum value = 25)</p>
                                <InputField staticStyle value={ratios.learner_to_toilet} readOnly
                            />
                            </Box>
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
            </div>
        </>
    )
}

export default function DashboardView() {
    const { loading, error, data } = useDataQuery(eventQuery);

    if (loading) return Loading();
    if (error) return <p>Error: {error.message}</p>;

    return (
        <div className={styles.container}>
            <Box height="100%">
                <Card>
                    <div className={styles.inner}>
                        <DashboardContent eventsData={data} />
                    </div>
                </Card>
            </Box>
        </div>);
}
