// src/App.jsx
import { Button } from "@/components/ui/button"
import FloatingButton from "@/components/FloatingButton"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

function App() {
  return (
    <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl shadow-2xl bg-neutral-900 border-neutral-800 text-white">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center gap-2 flex-wrap">
            <Badge variant="secondary" className="text-sm">React</Badge>
            <Badge variant="secondary" className="text-sm">Vite</Badge>
            <Badge variant="secondary" className="text-sm">Tailwind CSS</Badge>
            <Badge variant="secondary" className="text-sm">Shadcn/ui</Badge>
          </div>
          
          <CardTitle className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Welcome to Your Extension! 🚀
          </CardTitle>
          
          <CardDescription className="text-lg">
            Your LeetCode AI Assistant is ready to help you ace coding interviews
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-purple-900/20 border border-purple-800">
              <div className="text-3xl mb-2">💡</div>
              <h3 className="font-semibold text-purple-300 mb-1">Smart Hints</h3>
              <p className="text-sm text-purple-200/70">Get AI-powered hints without spoiling the solution</p>
            </div>

            <div className="p-4 rounded-lg bg-blue-900/20 border border-blue-800">
              <div className="text-3xl mb-2">⚡</div>
              <h3 className="font-semibold text-blue-300 mb-1">Real-time Streaming</h3>
              <p className="text-sm text-blue-200/70">Watch explanations appear as they're generated</p>
            </div>

            <div className="p-4 rounded-lg bg-green-900/20 border border-green-800">
              <div className="text-3xl mb-2">🎯</div>
              <h3 className="font-semibold text-green-300 mb-1">Problem Analysis</h3>
              <p className="text-sm text-green-200/70">Understand optimal approaches and complexity</p>
            </div>
          </div>

          <div className="p-6 bg-gradient-to-r from-purple-900/20 to-blue-900/20 rounded-lg border border-purple-800">
            <h3 className="font-semibold text-white mb-2">✨ Everything is Working!</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>Tailwind CSS is configured and running</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>Shadcn/ui components are installed</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>Vite + React + SWC is blazing fast</span>
              </li>
            </ul>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            size="lg" 
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            onClick={() => alert('Ready to build your extension! 🎉')}
          >
            Get Started
          </Button>
          <Button 
            size="lg" 
            variant="outline"
            onClick={() => console.log('Shadcn + Tailwind working perfectly!')}
          >
            View Console
          </Button>
        </CardFooter>
      </Card>
      <FloatingButton />
    </div>
  )
}

export default App;