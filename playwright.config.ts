import {defineConfig} from '@playwright/test'
import './tests/guard'
const baseURL='http://127.0.0.1:13461'
export default defineConfig({testDir:'tests/browser',timeout:45000,workers:1,use:{baseURL},webServer:{command:'npm start',env:{PORT:'13461'},url:baseURL+'/api/health',timeout:60000},projects:[{name:'desktop',use:{viewport:{width:1280,height:840}}},{name:'mobile',use:{viewport:{width:375,height:812}}}]})
