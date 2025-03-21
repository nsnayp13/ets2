const { createGlobPatternsForDependencies } = require('@nx/angular/tailwind');
const { join } = require('path');
const plugin = require('tailwindcss/plugin');

/** @type {import('tailwindcss').Config} */
module.exports = {
  mode: 'jit',
	content: [
		join(__dirname, 'src/**/!(*.stories|*.spec).{ts,html}'),
		...createGlobPatternsForDependencies(__dirname),
	],
	theme: {
    extend: {
      colors: {
        // Добавляем новый цвет
        'ets-color': '#4D79BC', // Пример: новый цвет с названием 'brand-blue'

        // Переопределяем существующие цвета
        red: {
          100: '#CE5A4A',  // Переопределяем светлый красный
          500: '#B14D40',  // Переопределяем основной красный
          900: '#934035',  // Переопределяем темный красный
        },
        blue: {
          100: '#598DDA',  // Переопределяем светлый синий
          500: '#4D79BC',  // Переопределяем основной синий
          900: '#41669E',  // Переопределяем темный синий
        },
        green: {
          100: '#B7CE78',  // Переопределяем светлый green
          500: '#9EB167',  // Переопределяем основной green
          900: '#849456',  // Переопределяем темный green
        },
        yellow: {
          100: '#D9AB38',  // Переопределяем светлый желтый
          500: '#BC9431',  // Переопределяем основной желтый
          900: '#A07E29',  // Переопределяем темный желтый
        },
        black: {
          100: '#6B6B6B',  // Переопределяем светлый черный
          500: '#4E4E4E',  // Переопределяем основной черный
          900: '#323232',  // Переопределяем темный черный
        },
        gray: {
          100: '#E3E3E3',  // Переопределяем светлый серый
          500: '#C6C6C6',  // Переопределяем основной серый
          900: '#AAAAAA',  // Переопределяем темный серый
        },
        slate: {
          100: '#D6DCE4',  // Переопределяем светлый серо-голубой
          500: '#BCC1C8',  // Переопределяем основной серо-голубой
          900: '#A0A4AA',  // Переопределяем темный серо-голубой
        },
        spacing: {
        '2.5': '0.625rem', // Значение для translate-y-2.5
        },
        translate: {
        '2.5': '0.625rem',  // Значение для translate-y-2.5
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: 0, transform: 'translateY(5px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        }
      }
    },
  },
	plugins: [
    require('tailwind-scrollbar')({ nocompatible: true }), // Плагин для скроллбара
    plugin(function ({ addUtilities }) {
      addUtilities({
        '.scrollbar-rounded-md::-webkit-scrollbar-thumb': {
          'border-radius': '8px', // Скругленный скроллбар
        },
      }, { variants: ['responsive'] });
    }),
  ],
};
