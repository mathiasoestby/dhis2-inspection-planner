import { useDataQuery } from "@dhis2/app-runtime";
import { useState } from "react";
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
} from "@dhis2/ui";

// All school inspections:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe

// School inspection values for a given org unit:
// https://research.im.dhis2.org/in5320g15/api/tracker/events.json?program=UxK2o06ScIe&orgUnit=dsNcRCZo2aV

// Data field values:
// https://research.im.dhis2.org/in5320g15/api/dataElements/DATAELEMENTID

const PAGE_SIZE = 10;
const PAGE_SIZES = ["5", "10", "15", "20", "25", "30", "35", "40", "45", "50"];

const eventQuery = {
  events: {
    resource: "tracker/events",
    params: {
      program: "UxK2o06ScIe", // program id for school inspections
      fields:
        "status,orgUnit,occurredAt,createdBy[username],updatedBy[username],dataValues[dataElement,value],notes",
      pageSize: PAGE_SIZE,
    },
  },
};

const metaDataQuery = {
  organisationUnits: {
    resource: "organisationUnits",
    params: ({ orgUnitIDs }) => ({
      filter: `id:in:[${orgUnitIDs.join(",")}]`,
      fields: "id,displayName",
    }),
  },
  dataElements: {
    resource: "dataElements",
    params: ({ dataElementIDs }) => ({
      filter: `id:in:[${dataElementIDs.join(",")}]`,
      fields: "id,formName",
    }),
  },
};

const mergeData = (eventsData, metaData) => {
  // A set of organisation unit IDs that appears in the school inspections done:
  const orgs = new Set(eventsData.events.events.map((event) => event.orgUnit));

  // Filter out org-objects which doesnt appear to have a school inspection:
  const orgsWithEvent = metaData.organisationUnits.organisationUnits.filter(
    (org) => orgs.has(org.id)
  );

  return orgsWithEvent.map((org) => {
    let matchedEvents = eventsData.events.events.filter(
      (event) => event.orgUnit === org.id
    );

    return {
      name: org.displayName,
      orgId: org.id,
      inspections: matchedEvents.map((event) => ({
        occurredAt: event.occurredAt,
        createdBy: event.createdBy,
        updatedBy: event.updatedBy,
        status: event.status,
        notes: event.notes.map((note) => {
          return note.value;
        }),
        elements: event.dataValues.map((value) => {
          // Find the name for the dataElement:
          const element = metaData.dataElements.dataElements.find(
            (element) => element.id === value.dataElement
          );
          return {
            dataName: element.formName,
            dataValue: value.value,
          };
        }),
      })),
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

function DashboardContent({ eventsData }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [currentPageSize, setCurrentPageSize] = useState(5);

  const [expandedRow, setExpandedRow] = useState(null);
  const [selectedInspection, setSelectedInspection] = useState(null);
  const [selectedName, setSelectedName] = useState("");

  const [teachers, setTeachers] = useState(0);
  const [seats, setSeats] = useState(0);
  const [learners, setLearners] = useState(0);
  const [textbooks, setTextbooks] = useState(0);
  const [toilets, setToilets] = useState(0);
  const [classrooms, setClassroom] = useState(0);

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
        setTeachers(
          (teachers) => teachers + Number(indicatorArray[i].dataValue)
        );
      } else if (
        indicatorArray[i].dataName === "Upper Secondary Certified Teachers"
      ) {
        setTeachers(
          (teachers) => teachers + Number(indicatorArray[i].dataValue)
        );
      } else if (indicatorArray[i].dataName === "Tertiary Certified Teachers") {
        setTeachers(
          (teachers) => teachers + Number(indicatorArray[i].dataValue)
        );
      }
      // total numbers of seats
      else if (indicatorArray[i].dataName === "Actual amount of searts") {
        setSeats((seats) => seats + Number(indicatorArray[i].dataValue));
      }
      // total numbers of learners
      else if (indicatorArray[i].dataName === "Learners") {
        setLearners(
          (learners) => learners + Number(indicatorArray[i].dataValue)
        );
      }
      // total numbers of textbooks
      else if (indicatorArray[i].dataName === "Amount of Maths Textbooks") {
        setTextbooks(
          (textbooks) => textbooks + Number(indicatorArray[i].dataValue)
        );
      } else if (indicatorArray[i].dataName === "Amount of Science Textbooks") {
        setTextbooks(
          (textbooks) => textbooks + Number(indicatorArray[i].dataValue)
        );
      } else if (indicatorArray[i].dataName === "CHK English Textbooks") {
        setTextbooks(
          (textbooks) => textbooks + Number(indicatorArray[i].dataValue)
        );
      } else if (
        indicatorArray[i].dataName === "Amount of Integrated Science Textbooks"
      ) {
        setTextbooks(
          (textbooks) => textbooks + Number(indicatorArray[i].dataValue)
        );
      } else if (indicatorArray[i].dataName === "Amount of SES Textbooks") {
        setTextbooks(
          (textbooks) => textbooks + Number(indicatorArray[i].dataValue)
        );
        // total number of classroom (including both the clean and secure and the non clean and secure classrooms)
      } else if (indicatorArray[i].dataName === "Total number of classrooms") {
        setClassroom(
          (classrooms) => classrooms + Number(indicatorArray[i].dataValue)
        );
      }
    }
  };

  const ratios = {
    teachers: teachers,
    seats: seats,
    learners: learners,
    textbooks: textbooks,
    toilets: toilets,
    classrooms: classrooms,

    seat_to_learner: seats / learners,
    textbook_to_learner: textbooks / learners,
    learner_to_classroom: learners / classrooms,
    learner_to_teacher: seats / learners,
    learner_to_toilet: seats / learners,
  };

  const handleOpen = (inspection, name) => {
    setSelectedInspection(inspection);
    setSelectedName(name);
    //handleRatios(inspection.elements);
    console.log(inspection.elements);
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
    console.log("something closes");
  };

  const orgUnitIDs = [
    ...new Set(eventsData.events.events.map((event) => event.orgUnit)),
  ];
  const dataElementIDs = [
    ...new Set(
      eventsData.events.events.flatMap((event) =>
        event.dataValues.map((dataValue) => dataValue.dataElement)
      )
    ),
  ];

  const { loading, error, data } = useDataQuery(metaDataQuery, {
    variables: { orgUnitIDs, dataElementIDs },
  });

  if (loading) return Loading();
  if (error) return <p>Error: {error.message}</p>;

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
            <DataTableColumnHeader>Status</DataTableColumnHeader>
          </DataTableRow>
        </DataTableHead>

        <DataTableBody>
          {schoolsOnCurrentPage.map((data, key) => (
            <DataTableRow
              key={key}
              expanded={expandedRow === key}
              onExpandToggle={() =>
                setExpandedRow(expandedRow === key ? null : key)
              }
              expandableContent={
                <DataTable>
                  <DataTableHead>
                    <DataTableRow key={key}>
                      <DataTableColumnHeader>Done by</DataTableColumnHeader>
                      <DataTableColumnHeader>Occurance</DataTableColumnHeader>
                      <DataTableColumnHeader>Status</DataTableColumnHeader>
                      <DataTableColumnHeader>Action</DataTableColumnHeader>
                    </DataTableRow>
                  </DataTableHead>

                  <DataTableBody>
                    {data.inspections.map((inspection, key) => (
                      <DataTableRow key={key}>
                        <DataTableCell staticStyle>
                          {inspection.createdBy.username}
                        </DataTableCell>
                        <DataTableCell staticStyle>
                          {inspection.occurredAt.split("T")[0]}
                        </DataTableCell>
                        <DataTableCell staticStyle>
                          {inspection.status}
                        </DataTableCell>
                        <DataTableCell staticStyle>
                          <Button
                            small
                            onClick={() => handleOpen(inspection, data.name)}
                          >
                            View
                          </Button>
                        </DataTableCell>
                      </DataTableRow>
                    ))}
                  </DataTableBody>
                </DataTable>
              }
            >
              <DataTableCell staticStyle>{data.name}</DataTableCell>
              <DataTableCell staticStyle>
                {data.inspections[0].occurredAt.split("T")[0]}
              </DataTableCell>
              <DataTableCell staticStyle>
                {data.inspections.length}
              </DataTableCell>
              <DataTableCell staticStyle>
                <Tag neutral>Neutral</Tag>
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTableBody>
      </DataTable>

      {selectedInspection && (
        <Modal onClose={handleClose}>
          <ModalTitle>Inspection - {selectedName}</ModalTitle>

          <ModalContent>
            {selectedInspection.elements.map((element, key) => (
              <Box key={key}>
                <p>{element.dataName}</p>
                <InputField staticStyle value={element.dataValue} readOnly />
              </Box>
            ))}
            <h3>Notes</h3>
            {selectedInspection.notes && selectedInspection.notes.length > 0 ? (
              selectedInspection.notes.map((note, key) => (
                <Box key={key}>
                  <InputField staticStyle value={note} readOnly />
                </Box>
              ))
            ) : (
              <p>No notes available.</p>
            )}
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
              <InputField
                staticStyle
                value={ratios.textbook_to_learner}
                readOnly
              />
            </Box>
            <Box>
              <p>Learner-to-classroom ratio (minimum value = 53)</p>
              <InputField
                staticStyle
                value={ratios.learner_to_classroom}
                readOnly
              />
            </Box>
            <Box>
              <p>Learner-to-teacher ratio (minimum value = 45)</p>
              <InputField
                staticStyle
                value={ratios.learner_to_teacher}
                readOnly
              />
            </Box>
            <Box>
              <p>Learner-to-toilet ratio (minimum value = 25)</p>
              <InputField
                staticStyle
                value={ratios.learner_to_toilet}
                readOnly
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
    </>
  );
}

export default function DashboardView() {
  const { loading, error, data } = useDataQuery(eventQuery);

  if (loading) return Loading();
  if (error) return <p>Error: {error.message}</p>;

  return <DashboardContent eventsData={data} />;
}
