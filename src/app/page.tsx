"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { api } from "~/trpc/react";

export default function LandingPage() {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // Check if the user is logged in
  const { data, isLoading } = api.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
    enabled: true,
  });
  
  // If user is logged in, redirect to dashboard
  useEffect(() => {
    if (!isLoading && data?.user) {
      router.push("/dashboard");
    }
  }, [data, isLoading, router]);
  
  // Animation effect
  useEffect(() => {
    setIsVisible(true);
  }, []);
  
  // Carousel auto-rotation
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselItems.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Carousel navigation
  const goToSlide = useCallback((index: number) => {
    setCurrentSlide(index);
  }, []);
  
  // Features section
  const features = [
    {
      title: "AI-Powered Analytics",
      description: "Gain deep insights into your content with machine learning algorithms that analyze engagement patterns.",
      icon: (
        <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    {
      title: "Smart Content Organization",
      description: "Automatically categorize and tag your content to improve discoverability and user experience.",
      icon: (
        <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },
    {
      title: "Collaborative Workflow",
      description: "Work seamlessly with your team through role-based permissions and real-time updates.",
      icon: (
        <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
  ];
  
  // Testimonials data
  const testimonials = [
    {
      content: "Smart CMS transformed our content workflow. The AI recommendations have increased our engagement by 40%.",
      author: "Sarah Johnson",
      role: "Content Director, TechFuture"
    },
    {
      content: "The collaborative features made team coordination seamless. We're publishing twice as much quality content now.",
      author: "Michael Chen",
      role: "Editor in Chief, MediaPulse"
    },
    {
      content: "Smart organization and powerful analytics in one platform. It's been a game-changer for our content strategy.",
      author: "Priya Sharma",
      role: "Marketing Lead, GrowthLabs"
    },
  ];
  
  // Carousel items
  const carouselItems = [
    {
      title: "Intelligent Content Management",
      description: "AI-powered tools to organize and optimize your content strategy",
      imageComponent: (
        <div className="h-full w-full rounded-2xl p-6 flex items-center justify-center overflow-hidden">
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="absolute w-48 h-48 bg-blue-600/20 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute w-36 h-36 bg-purple-600/20 rounded-full blur-3xl animate-pulse delay-700"></div>
            <div className="relative z-10 w-full">
              <div className="w-full bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 mb-4 border border-gray-700">
                <div className="h-4 w-3/4 bg-gray-700 rounded mb-2"></div>
                <div className="h-4 w-1/2 bg-gray-700 rounded"></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 border border-gray-700">
                  <div className="h-20 bg-blue-900/50 rounded mb-2"></div>
                  <div className="h-4 w-full bg-gray-700 rounded mb-2"></div>
                  <div className="h-4 w-3/4 bg-gray-700 rounded"></div>
                </div>
                <div className="bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 border border-gray-700">
                  <div className="h-20 bg-purple-900/50 rounded mb-2"></div>
                  <div className="h-4 w-full bg-gray-700 rounded mb-2"></div>
                  <div className="h-4 w-1/2 bg-gray-700 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Collaborative Workflow",
      description: "Team-based content creation and approval processes",
      imageComponent: (
        <div className="h-full w-full rounded-2xl p-6 flex items-center justify-center overflow-hidden">
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="absolute w-48 h-48 bg-green-600/20 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute w-36 h-36 bg-blue-600/20 rounded-full blur-3xl animate-pulse delay-700"></div>
            <div className="relative z-10 w-full">
              <div className="flex gap-4 mb-4">
                <div className="w-1/3 bg-gray-800/70 backdrop-blur-sm rounded-lg p-3 border border-gray-700">
                  <div className="h-8 w-8 rounded-full bg-green-500/30 mb-2 flex items-center justify-center">
                    <div className="h-4 w-4 rounded-full bg-green-500"></div>
                  </div>
                  <div className="h-3 w-full bg-gray-700 rounded mb-2"></div>
                  <div className="h-3 w-2/3 bg-gray-700 rounded"></div>
                </div>
                <div className="w-1/3 bg-gray-800/70 backdrop-blur-sm rounded-lg p-3 border border-gray-700">
                  <div className="h-8 w-8 rounded-full bg-yellow-500/30 mb-2 flex items-center justify-center">
                    <div className="h-4 w-4 rounded-full bg-yellow-500"></div>
                  </div>
                  <div className="h-3 w-full bg-gray-700 rounded mb-2"></div>
                  <div className="h-3 w-2/3 bg-gray-700 rounded"></div>
                </div>
                <div className="w-1/3 bg-gray-800/70 backdrop-blur-sm rounded-lg p-3 border border-gray-700">
                  <div className="h-8 w-8 rounded-full bg-blue-500/30 mb-2 flex items-center justify-center">
                    <div className="h-4 w-4 rounded-full bg-blue-500"></div>
                  </div>
                  <div className="h-3 w-full bg-gray-700 rounded mb-2"></div>
                  <div className="h-3 w-2/3 bg-gray-700 rounded"></div>
                </div>
              </div>
              <div className="bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 border border-gray-700">
                <div className="h-4 w-1/2 bg-gray-700 rounded mb-3"></div>
                <div className="h-3 w-full bg-gray-700 rounded mb-2"></div>
                <div className="h-3 w-full bg-gray-700 rounded mb-2"></div>
                <div className="h-3 w-3/4 bg-gray-700 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Analytics & Insights",
      description: "Data-driven content performance metrics and recommendations",
      imageComponent: (
        <div className="h-full w-full rounded-2xl p-6 flex items-center justify-center overflow-hidden">
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="absolute w-48 h-48 bg-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute w-36 h-36 bg-cyan-600/20 rounded-full blur-3xl animate-pulse delay-700"></div>
            <div className="relative z-10 w-full">
              <div className="w-full bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 mb-4 border border-gray-700">
                <div className="flex justify-between items-center mb-2">
                  <div className="h-4 w-1/4 bg-gray-700 rounded"></div>
                  <div className="flex gap-2">
                    <div className="h-4 w-8 bg-blue-700/50 rounded"></div>
                    <div className="h-4 w-8 bg-purple-700/50 rounded"></div>
                  </div>
                </div>
                <div className="h-32 bg-gradient-to-b from-blue-900/20 to-purple-900/20 rounded-lg p-2">
                  <div className="relative h-full w-full">
                    <div className="absolute bottom-0 left-0 w-full h-px bg-gray-700"></div>
                    <div className="absolute bottom-0 left-0 h-[20%] w-6 bg-blue-600/50 rounded-t"></div>
                    <div className="absolute bottom-0 left-8 h-[40%] w-6 bg-blue-600/50 rounded-t"></div>
                    <div className="absolute bottom-0 left-16 h-[70%] w-6 bg-purple-600/50 rounded-t"></div>
                    <div className="absolute bottom-0 left-24 h-[50%] w-6 bg-blue-600/50 rounded-t"></div>
                    <div className="absolute bottom-0 left-32 h-[80%] w-6 bg-purple-600/50 rounded-t"></div>
                    <div className="absolute bottom-0 left-40 h-[30%] w-6 bg-blue-600/50 rounded-t"></div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 border border-gray-700">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-cyan-900/50"></div>
                    <div className="h-4 w-3/4 bg-gray-700 rounded"></div>
                  </div>
                  <div className="mt-2 h-16 rounded overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-cyan-900/30 to-blue-900/30"></div>
                  </div>
                </div>
                <div className="bg-gray-800/70 backdrop-blur-sm rounded-lg p-4 border border-gray-700">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-purple-900/50"></div>
                    <div className="h-4 w-3/4 bg-gray-700 rounded"></div>
                  </div>
                  <div className="mt-2 h-16 rounded overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-purple-900/30 to-pink-900/30"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900">
      <div className="flex-grow">
      {/* Hero section */}
      <div className="relative pb-32 overflow-hidden">
        {/* Background glow effect */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-700/20 via-transparent to-transparent"></div>
        
        {/* Navigation */}
        <nav className="relative z-10 flex items-center justify-between px-6 py-6 lg:px-8" aria-label="Global">
          <div className="flex lg:flex-1">
            <a href="#" className="-m-1.5 p-1.5">
              <span className="sr-only">Smart CMS</span>
              <h1 className="text-2xl font-bold gradient-text">Smart CMS</h1>
            </a>
          </div>
          <div className="flex gap-x-6">
            <Link
              href="/auth/login"
              className="rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 glow-effect"
            >
              Log in
            </Link>
            <Link
              href="/auth/register"
              className="rounded-md bg-gray-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm border border-gray-700 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Register
            </Link>
          </div>
        </nav>

        {/* Hero content */}
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="pt-20 pb-24 sm:pb-32">
            <div className="mx-auto max-w-2xl lg:mx-0 lg:grid lg:max-w-none lg:grid-cols-2 lg:gap-x-16 lg:gap-y-6 xl:grid-cols-1 xl:grid-rows-1 xl:gap-x-8">
              <div className="mt-6 max-w-xl lg:mt-0 xl:col-end-1 xl:row-start-1">
                <div
                  className={`transition-all duration-1000 delay-300 transform ${
                    isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                  }`}
                >
                  <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
                    <span className="gradient-text">Smart Content Management</span> for the Modern Web
                  </h1>
                  <p className="mt-6 text-lg leading-8 text-gray-300">
                    A powerful, AI-driven content management system that helps you create, organize, and optimize your content with intelligent analytics and collaborative workflows.
                  </p>
                  <div className="mt-10 flex items-center gap-x-6">
                    <Link
                      href="/auth/register"
                      className="rounded-md bg-blue-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 glow-effect"
                    >
                      Get started
                    </Link>
                    <a href="#features" className="text-base font-semibold leading-6 text-white">
                      Learn more <span aria-hidden="true">→</span>
                    </a>
                  </div>
                </div>
              </div>
              {/* Carousel */}
              <div className="mt-10 aspect-[4/3] w-full max-w-lg rounded-2xl object-cover sm:mt-16 lg:mt-0 lg:max-w-none xl:row-span-2 xl:row-end-2 glass">
                <div className="relative h-full w-full rounded-2xl overflow-hidden">
                  {/* Carousel slides */}
                  <div className="h-full relative">
                    {carouselItems.map((item, index) => (
                      <div
                        key={index}
                        className={`absolute inset-0 transition-opacity duration-1000 ${
                          currentSlide === index ? 'opacity-100 z-10' : 'opacity-0 z-0'
                        }`}
                      >
                        <div className="px-6 py-4">
                          <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                          <p className="text-gray-300 mb-4">{item.description}</p>
                        </div>
                        {item.imageComponent}
                      </div>
                    ))}
                  </div>
                  
                  {/* Carousel indicators */}
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                    {carouselItems.map((_, index) => (
                      <button
                        key={index}
                        className={`w-3 h-3 rounded-full transition-colors ${
                          currentSlide === index ? 'bg-blue-500' : 'bg-gray-600'
                        }`}
                        onClick={() => goToSlide(index)}
                        aria-label={`Go to slide ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features section */}
      <div id="features" className="relative py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Powerful features for content creators
            </h2>
            <p className="mt-6 text-lg leading-8 text-gray-300">
              Everything you need to create, manage, and optimize your content in one intelligent platform
            </p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
              {features.map((feature, index) => (
                <div 
                  key={feature.title} 
                  className={`hover-card flex flex-col glass rounded-xl p-6 transition-all duration-700 transform ${
                    isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                  }`}
                  style={{ transitionDelay: `${index * 150 + 500}ms` }}
                >
                  <dt className="flex items-center gap-x-3 text-xl font-semibold leading-7 text-white">
                    <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-blue-600/10">
                      {feature.icon}
                    </div>
                    {feature.title}
                  </dt>
                  <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-gray-300">
                    <p className="flex-auto">{feature.description}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Testimonials section */}
      <div className="relative py-24 sm:py-32 bg-gray-900/50 backdrop-blur-sm">
        <div className="absolute inset-0 bg-gradient-to-b from-gray-900/0 via-gray-900/50 to-gray-900/0"></div>
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Loved by content creators
            </h2>
            <p className="mt-4 text-lg leading-8 text-gray-300">
              See what our users are saying about Smart CMS
            </p>
          </div>
          
          <div className="mx-auto mt-16 grid max-w-2xl grid-cols-1 gap-8 lg:mx-0 lg:max-w-none lg:grid-cols-3">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className={`glass rounded-2xl p-8 transition-all duration-700 transform hover:-translate-y-1 hover:shadow-lg ${
                  isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                }`}
                style={{ transitionDelay: `${index * 150 + 800}ms` }}
              >
                <blockquote className="text-lg text-gray-200 leading-8">
                  "{testimonial.content}"
                </blockquote>
                <div className="mt-6 flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                    {testimonial.author[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{testimonial.author}</p>
                    <p className="text-sm text-gray-400">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA section */}
      <div className="relative py-16">
        {/* <div className="absolute inset-x-0 top-0 -z-10 transform-gpu overflow-hidden blur-3xl" aria-hidden="true">
          <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-blue-800 to-purple-800 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"></div>
        </div> */}
        
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to transform your content?</h2>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-gray-300">
              Join thousands of content creators who are using our platform to create engaging, optimized content.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link
                href="/auth/register"
                className="rounded-md bg-blue-600 px-5 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 glow-effect"
              >
                Get started
              </Link>
              <Link href="/auth/login" className="text-base font-semibold leading-6 text-white">
                Sign in <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
      
      </div>
      
      {/* Footer */}
      <footer className="mt-auto pt-50 bg-gray-900 border-t border-gray-800">
        <div className="mx-auto max-w-7xl px-6 py-12 md:flex md:items-center md:justify-between lg:px-8">
          <div className="mt-8 md:order-1 md:mt-0">
            <p className="text-center text-sm leading-5 text-gray-400">
              &copy; {new Date().getFullYear()} Smart CMS. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
