import React from "react";
import { Menu, MenuItem } from "@dhis2/ui";

export function Navigation(props) {
	return (
    	<Menu>
      		<MenuItem
				label="Home"
				active={props.activePage == "Home"}
				onClick={() => props.activePageHandler("Home")}
	      	/>

			<MenuItem
				label="Stats"
				active={props.activePage == "Stats"}
				onClick={() => props.activePageHandler("Stats")}
			/>

			<MenuItem
				label="Inspection Form"
				active={props.activePage == "Inspection Form"}
				onClick={() => props.activePageHandler("Inspection Form")}
			/>

			<MenuItem
				label="School Planner"
				active={props.activePage == "School Planner"}
				onClick={() => props.activePageHandler("School Planner")}
			/>

			<MenuItem
				label="Dashboard"
				active={props.activePage == "Dashboard"}
				onClick={() => props.activePageHandler("Dashboard")}
			/>
    	</Menu>
  	);
}
