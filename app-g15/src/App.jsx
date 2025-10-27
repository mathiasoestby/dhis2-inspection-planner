import { useDataQuery } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import React from 'react'
import classes from './App.module.css'
import { useState } from 'react'
import { Navigation } from './Navigation.jsx'
import { Dashboard } from './pages/dashboard/Dashboard.jsx'

// './locales' will be populated after running start or build scripts
import './locales'

const query = {
    me: {
        resource: 'me',
    },
}

const MyApp = () => {
    const [activePage, setActivePage] = useState("Home");

  	function activePageHandler(page) {
    	setActivePage(page);
  	}

  	return (
    	<div className={classes.container}>
      		<div className={classes.left}>
       			<Navigation
          			activePage={activePage}
          			activePageHandler={activePageHandler}
		    	/>
			</div>

			<div className={classes.right}>
                {activePage === "Home"}
				{activePage === "Dashboard" && <Dashboard />}
			</div>
    	</div>
	);    
}

export default MyApp
