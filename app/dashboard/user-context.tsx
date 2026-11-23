'use client'
import { createContext, useContext } from 'react'

export type Role = 'admin' | 'salesman'
export type UserInfo = { role: Role; name: string }

export const UserContext = createContext<UserInfo | null>(null)
export const useUser = () => useContext(UserContext)
