import { useState } from 'react'
import { useCurrentUser } from './auth/useCurrentUser'
import { Game } from './game'
import { ProjectProvider } from './projects/ProjectContext'
import { CollabProvider } from './collab/CollabProvider'
import { AssetsProvider } from './projects/assets/AssetsContext'
import { TopBar } from './projects/components/TopBar'
import { ProjectsModal } from './projects/components/ProjectsModal'
import { UserModal } from './projects/components/UserModal'
import { BootstrapErrorBanner } from './projects/components/BootstrapErrorBanner'
import styles from './App.module.css'

function App() {
    const [modalOpen, setModalOpen] = useState(false)
    const [userModalOpen, setUserModalOpen] = useState(false)
    const { user, isReady: isUserReady, setUser } = useCurrentUser()

    return (
        <ProjectProvider>
            <CollabProvider>
                <AssetsProvider>
                    <BootstrapErrorBanner />
                    <TopBar
                        onOpenProjects={() => setModalOpen(true)}
                        onOpenUser={() => setUserModalOpen(true)}
                        isUserReady={isUserReady}
                    />
                    <div className={styles.appBody}>
                        <Game />
                    </div>
                    <ProjectsModal
                        open={modalOpen}
                        onClose={() => setModalOpen(false)}
                    />
                    <UserModal
                        open={userModalOpen}
                        user={user}
                        onLogin={setUser}
                        onLogout={() => setUser(null)}
                        onUserChange={setUser}
                        onClose={() => setUserModalOpen(false)}
                    />
                </AssetsProvider>
            </CollabProvider>
        </ProjectProvider>
    )
}

export default App
