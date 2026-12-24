/*
* <license header>
*/

import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { getToken } from '../authApi'

/** Shows its children only when the user is logged in, otherwise sends them to the login page. */
export const ProtectedRoute = ({ children }) => {
  const location = useLocation()

  if (!getToken()) {
    return <Navigate to='/login' replace state={{ from: location.pathname }} />
  }
  return children
}
