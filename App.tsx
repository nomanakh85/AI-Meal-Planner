
import React, { useState } from 'react';
import MealPlanner from './components/MealPlanner';
import PhotoEditor from './components/PhotoEditor';
import VideoCreator from './components/VideoCreator';
import VoiceChef from './components/VoiceChef';
import TabButton from './components/TabButton';
import { PlannerIcon } from './components/icons/PlannerIcon';
import { EditIcon } from './components/icons/EditIcon';
import { VideoIcon } from './components/icons/VideoIcon';
import { ChefHatIcon } from './components/icons/ChefHatIcon';

type Tab = 'planner' | 'editor' | 'video' | 'voice';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('planner');

  const renderContent = () => {
    switch (activeTab) {
      case 'planner':
        return <MealPlanner />;
      case 'editor':
        return <PhotoEditor />;
      case 'video':
        return <VideoCreator />;
      case 'voice':
        return <VoiceChef />;
      default:
        return <MealPlanner />;
    }
  };

  return (
    <div className="min-h-screen bg-base-200 font-sans">
      <header className="bg-base-100/80 backdrop-blur-md shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Gemini <span className="text-brand-primary">Gourmet</span>
          </h1>
          <nav className="hidden md:flex items-center space-x-2 bg-base-300 p-1 rounded-full">
            <TabButton isActive={activeTab === 'planner'} onClick={() => setActiveTab('planner')}><PlannerIcon /> Meal Planner</TabButton>
            <TabButton isActive={activeTab === 'editor'} onClick={() => setActiveTab('editor')}><EditIcon /> Photo Editor</TabButton>
            <TabButton isActive={activeTab === 'video'} onClick={() => setActiveTab('video')}><VideoIcon /> Video Creator</TabButton>
            <TabButton isActive={activeTab === 'voice'} onClick={() => setActiveTab('voice')}><ChefHatIcon /> Voice Chef</TabButton>
          </nav>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        {renderContent()}
      </main>

      {/* Mobile Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-base-100 shadow-t-lg p-2 flex justify-around">
         <TabButton isMobile={true} isActive={activeTab === 'planner'} onClick={() => setActiveTab('planner')}><PlannerIcon /></TabButton>
         <TabButton isMobile={true} isActive={activeTab === 'editor'} onClick={() => setActiveTab('editor')}><EditIcon /></TabButton>
         <TabButton isMobile={true} isActive={activeTab === 'video'} onClick={() => setActiveTab('video')}><VideoIcon /></TabButton>
         <TabButton isMobile={true} isActive={activeTab === 'voice'} onClick={() => setActiveTab('voice')}><ChefHatIcon /></TabButton>
      </nav>
      {/* Spacer for mobile nav */}
      <div className="h-20 md:hidden"></div>
    </div>
  );
};

export default App;
