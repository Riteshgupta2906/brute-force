
// src/inject/extractors.js

let questionDataCache = null;
let lastExtractedSlug = null;

export const extractFromNextData = () => {
  try {
    const pathname = window.location.pathname;
    const slugMatch = pathname.match(/\/problems\/([^/]+)/);
    
    if (!slugMatch) {
      console.log('[LeetCode AI] Not a problem page');
      return null;
    }
    
    const currentSlug = slugMatch[1];
    
    if (lastExtractedSlug === currentSlug && 
        questionDataCache && 
        Date.now() - questionDataCache.timestamp < 5000) {
      console.log('[LeetCode AI] Using cached data for:', currentSlug);
      return questionDataCache;
    }
    
    const nextDataScript = document.getElementById('__NEXT_DATA__');
    
    if (!nextDataScript) {
      console.warn('[LeetCode AI] __NEXT_DATA__ script not found');
      return null;
    }
    
    const nextData = JSON.parse(nextDataScript.textContent);
    console.log('[LeetCode AI] __NEXT_DATA__ parsed successfully');
    
    const queries = nextData?.props?.pageProps?.dehydratedState?.queries;
    
    if (!queries || !Array.isArray(queries)) {
      console.warn('[LeetCode AI] No queries found in __NEXT_DATA__');
      return null;
    }
    
    const questionQuery = queries.find(query => {
      const queryKey = query?.queryKey;
      return Array.isArray(queryKey) && queryKey[0] === 'questionDetail';
    });
    
    if (!questionQuery) {
      console.warn('[LeetCode AI] questionDetail query not found');
      return null;
    }
    
    const questionData = questionQuery?.state?.data?.question;
    
    if (!questionData) {
      console.warn('[LeetCode AI] Question data not found in query');
      return null;
    }
    
    const extractedData = {
      questionId: questionData.questionId,
      questionFrontendId: questionData.questionFrontendId,
      title: questionData.title,
      titleSlug: questionData.titleSlug,
      content: questionData.content,
      difficulty: questionData.difficulty,
      likes: questionData.likes,
      dislikes: questionData.dislikes,
      exampleTestcases: questionData.exampleTestcases,
      sampleTestCase: questionData.sampleTestCase,
      hints: questionData.hints || [],
      topicTags: questionData.topicTags?.map(tag => ({
        name: tag.name,
        slug: tag.slug,
        translatedName: tag.translatedName
      })) || [],
      categoryTitle: questionData.categoryTitle,
      codeSnippets: questionData.codeSnippets?.map(snippet => ({
        lang: snippet.lang,
        langSlug: snippet.langSlug,
        code: snippet.code
      })) || [],
      stats: questionData.stats ? JSON.parse(questionData.stats) : null,
      isPaidOnly: questionData.isPaidOnly || false,
      isLiked: questionData.isLiked,
      similarQuestions: questionData.similarQuestions ? 
        JSON.parse(questionData.similarQuestions) : [],
      companyTagStats: questionData.companyTagStats,
      hasSolution: questionData.hasSolution || false,
      hasVideoSolution: questionData.hasVideoSolution || false,
      source: '__NEXT_DATA__',
      timestamp: Date.now(),
      extractedAt: new Date().toISOString(),
      url: window.location.href,
      pathname: pathname
    };
    
    questionDataCache = extractedData;
    lastExtractedSlug = currentSlug;
    
    console.log('[LeetCode AI] ✅ Question data extracted:', {
      title: extractedData.title,
      difficulty: extractedData.difficulty,
      topics: extractedData.topicTags.map(t => t.name).join(', ')
    });
    
    return extractedData;
    
  } catch (error) {
    console.error('[LeetCode AI] Error extracting from __NEXT_DATA__:', error);
    return null;
  }
};

export const resetCache = () => {
    questionDataCache = null;
    lastExtractedSlug = null;
    console.log('[LeetCode AI] Cache reset');
};

export const sendQuestionData = (data) => {
  if (!data) return;
  
  window.postMessage({ 
    type: 'LEETCODE_AI_QUESTION_DATA', 
    payload: data
  }, '*');
  
  console.log('[LeetCode AI] Question data sent to content script');
};
