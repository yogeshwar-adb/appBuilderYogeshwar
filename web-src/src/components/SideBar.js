/* 
* <license header>
*/

import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { getToken } from '../authApi'

function SideBar () {
    // re-render on every navigation so the menu follows login/logout
    useLocation()
    const loggedIn = !!getToken()
    return (
        <ul className="SideNav">
            <li className="SideNav-item">
                <NavLink
                    className={({ isActive }) => `SideNav-itemLink ${isActive ? 'is-selected' : ''}`}
                    aria-current="page"
                    to="/actions"
                >
                    Your App Actions
                </NavLink>
            </li>
            <li className="SideNav-item">
                <NavLink
                    className={({ isActive }) => `SideNav-itemLink ${isActive ? 'is-selected' : ''}`}
                    aria-current="page"
                    to="/products"
                >
                    Products
                </NavLink>
            </li>
            {!loggedIn && (
                <>
                    <li className="SideNav-item">
                        <NavLink
                            className={({ isActive }) => `SideNav-itemLink ${isActive ? 'is-selected' : ''}`}
                            aria-current="page"
                            to="/signup"
                        >
                            Sign up
                        </NavLink>
                    </li>
                    <li className="SideNav-item">
                        <NavLink
                            className={({ isActive }) => `SideNav-itemLink ${isActive ? 'is-selected' : ''}`}
                            aria-current="page"
                            to="/login"
                        >
                            Log in
                        </NavLink>
                    </li>
                </>
            )}
        </ul>
    )
}

export default SideBar
