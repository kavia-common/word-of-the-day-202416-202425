#!/bin/bash
cd /home/kavia/workspace/code-generation/word-of-the-day-202416-202425/word_of_the_day_frontend
npm run build
EXIT_CODE=$?
if [ $EXIT_CODE -ne 0 ]; then
   exit 1
fi

