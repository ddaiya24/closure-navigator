import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'./browser-tests',use:{baseURL:'http://127.0.0.1:3300',channel:'chrome'},webServer:{command:'npm run start -- -H 127.0.0.1 -p 3300',url:'http://127.0.0.1:3300/community',reuseExistingServer:false}})
